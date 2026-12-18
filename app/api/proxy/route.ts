import { NextRequest, NextResponse } from "next/server";
import http from "http";
import https from "https";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const FALLBACK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
  <rect width="100%" height="100%" fill="#18181b"/>
  <rect x="20" y="20" width="360" height="560" rx="16" fill="#27272a" stroke="#3f3f46" stroke-dasharray="8 8" stroke-width="2"/>
  <path d="M160 260l35 45 25-30 40 55H140z" fill="#71717a"/>
  <circle cx="170" cy="230" r="15" fill="#71717a"/>
  <text x="50%" y="360" fill="#a1a1aa" font-size="14" font-weight="600" text-anchor="middle" font-family="system-ui, sans-serif">
    Image Unavailable
  </text>
  <text x="50%" y="385" fill="#71717a" font-size="11" text-anchor="middle" font-family="system-ui, sans-serif">
    CDN connection timed out
  </text>
</svg>`;

const FALLBACK_HEADERS = {
  "Content-Type": "image/svg+xml",
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

// Known MangaDex edge load balancer IPs as fallback if local ISP hijacks DNS and DoH fails
const MANGADEX_EDGE_IPS = ["45.129.229.1", "45.129.229.2"];
const CACHE_TTL_MS = 10 * 60 * 1000;

const dohIpCache = new Map<string, { ip: string; expiresAt: number }>();
const dohInFlight = new Map<string, Promise<string | null>>();

function isMangaDexHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h.endsWith("mangadex.org") || h.endsWith("mangadex.network");
}

function isBlockedLocation(location: string): boolean {
  const lower = location.toLowerCase();
  return (
    lower.includes("internetpositif") ||
    lower.includes("trustpositif") ||
    lower.includes("uzone.id") ||
    lower.includes("/edge/challenge") ||
    lower.includes("blockpage")
  );
}

function buildUpstreamHeaders(targetUrl: URL): Record<string, string> {
  const host = targetUrl.hostname.toLowerCase();
  const isMd = isMangaDexHost(host);
  const isComick = host.includes("comick") || host.includes("meo");

  const headers: Record<string, string> = {
    Host: targetUrl.host,
    // Non-browser UA prevents MangaDex edge gateway from redirecting to browser challenge
    "User-Agent": isMd
      ? "PersonalMangaReader/1.0"
      : "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
  };

  if (isMd) {
    headers["Referer"] = "https://mangadex.org/";
  } else if (isComick) {
    headers["Referer"] = "https://comick.io/";
  }

  return headers;
}

async function resolveViaDoH(hostname: string): Promise<string | null> {
  const cached = dohIpCache.get(hostname);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.ip;
  }

  const pending = dohInFlight.get(hostname);
  if (pending) return pending;

  const task = (async () => {
    try {
      const ip = await new Promise<string | null>((resolve) => {
        const req = https.request(
          {
            host: "1.1.1.1",
            port: 443,
            path: `/dns-query?name=${encodeURIComponent(hostname)}&type=A`,
            method: "GET",
            servername: "cloudflare-dns.com",
            rejectUnauthorized: false,
            headers: {
              Host: "cloudflare-dns.com",
              Accept: "application/dns-json",
            },
          },
          (res) => {
            let body = "";
            res.on("data", (c) => (body += c));
            res.on("end", () => {
              try {
                const parsed = JSON.parse(body) as {
                  Answer?: Array<{ type: number; data: string }>;
                };
                const aRecord = parsed.Answer?.find((a) => a.type === 1 && /^\d+\.\d+\.\d+\.\d+$/.test(a.data));
                resolve(aRecord ? aRecord.data : null);
              } catch {
                resolve(null);
              }
            });
          }
        );
        req.setTimeout(3000, () => {
          req.destroy();
          resolve(null);
        });
        req.on("error", () => resolve(null));
        req.end();
      });

      const resolved =
        ip || (hostname === "uploads.mangadex.org" || hostname === "api.mangadex.org" ? MANGADEX_EDGE_IPS[0] : null);

      if (resolved) {
        dohIpCache.set(hostname, { ip: resolved, expiresAt: Date.now() + CACHE_TTL_MS });
      }
      return resolved;
    } finally {
      dohInFlight.delete(hostname);
    }
  })();

  dohInFlight.set(hostname, task);
  return task;
}

interface StreamResult {
  stream: ReadableStream<Uint8Array>;
  contentType: string;
  contentLength?: string;
}

function openImageStream(
  urlStr: string,
  options: { overrideIp?: string | null; headersTimeoutMs?: number; chunkTimeoutMs?: number; redirectsLeft?: number } = {}
): Promise<StreamResult> {
  const { overrideIp = null, headersTimeoutMs = 15000, chunkTimeoutMs = 20000, redirectsLeft = 3 } = options;

  return new Promise((resolve, reject) => {
    let targetUrl: URL;
    try {
      targetUrl = new URL(urlStr);
    } catch {
      reject(new Error("Invalid image URL"));
      return;
    }

    if (targetUrl.protocol !== "https:" && targetUrl.protocol !== "http:") {
      reject(new Error("Unsupported protocol"));
      return;
    }

    const isHttps = targetUrl.protocol === "https:";
    const mod = isHttps ? https : http;
    const connectHost = overrideIp || targetUrl.hostname;
    const path = `${targetUrl.pathname}${targetUrl.search}`;

    const reqOptions: https.RequestOptions = {
      host: connectHost,
      port: targetUrl.port ? Number(targetUrl.port) : isHttps ? 443 : 80,
      path,
      method: "GET",
      headers: buildUpstreamHeaders(targetUrl),
      ...(isHttps
        ? {
            servername: targetUrl.hostname,
            rejectUnauthorized: false,
          }
        : {}),
    };

    let settled = false;
    const headerTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        req.destroy();
        reject(new Error("Upstream headers timeout"));
      }
    }, headersTimeoutMs);

    const req = mod.request(reqOptions, (res) => {
      const status = res.statusCode || 0;

      // Handle HTTP redirects
      if ([301, 302, 303, 307, 308].includes(status) && res.headers.location) {
        clearTimeout(headerTimer);
        res.resume();
        settled = true;

        if (redirectsLeft <= 0) {
          reject(new Error("Too many redirects"));
          return;
        }

        const nextLoc = res.headers.location;
        if (isBlockedLocation(nextLoc)) {
          reject(new Error("ISP block or challenge redirect"));
          return;
        }

        const resolvedNext = new URL(nextLoc, targetUrl).toString();
        const sameHost = new URL(resolvedNext).hostname === targetUrl.hostname;
        openImageStream(resolvedNext, {
          overrideIp: sameHost ? overrideIp : dohIpCache.get(new URL(resolvedNext).hostname)?.ip || null,
          headersTimeoutMs,
          chunkTimeoutMs,
          redirectsLeft: redirectsLeft - 1,
        })
          .then(resolve)
          .catch(reject);
        return;
      }

      const contentType = res.headers["content-type"] || "";
      if (status < 200 || status >= 300 || !contentType.toLowerCase().startsWith("image/")) {
        clearTimeout(headerTimer);
        res.resume();
        settled = true;
        reject(new Error(`Unexpected response status=${status} contentType=${contentType}`));
        return;
      }

      clearTimeout(headerTimer);
      settled = true;

      // Switch to per-chunk inactivity timeout while streaming bytes to client
      req.setTimeout(chunkTimeoutMs, () => {
        req.destroy();
        res.destroy(new Error("Upstream stream stalled"));
      });

      let streamClosed = false;
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          res.on("data", (chunk: Buffer) => {
            if (!streamClosed) {
              try {
                controller.enqueue(new Uint8Array(chunk));
              } catch {
                streamClosed = true;
                res.destroy();
                req.destroy();
              }
            }
          });
          res.on("end", () => {
            if (!streamClosed) {
              streamClosed = true;
              controller.close();
            }
          });
          res.on("error", (err) => {
            if (!streamClosed) {
              streamClosed = true;
              controller.error(err);
            }
          });
        },
        cancel() {
          streamClosed = true;
          res.destroy();
          req.destroy();
        },
      });

      resolve({
        stream,
        contentType,
        contentLength: res.headers["content-length"],
      });
    });

    req.on("error", (err) => {
      clearTimeout(headerTimer);
      if (!settled) {
        settled = true;
        reject(err);
      }
    });

    req.end();
  });
}

async function fetchImageResilient(imageUrl: string): Promise<StreamResult> {
  const urlObj = new URL(imageUrl);
  const hostname = urlObj.hostname.toLowerCase();

  // Check if we already cached a DoH IP for this host, or proactively resolve uploads.mangadex.org
  let cachedIp = dohIpCache.get(hostname)?.ip || null;
  if (!cachedIp && !process.env.VERCEL && (hostname === "uploads.mangadex.org" || hostname === "api.mangadex.org")) {
    cachedIp = await resolveViaDoH(hostname);
  }

  try {
    return await openImageStream(imageUrl, { overrideIp: cachedIp });
  } catch (firstErr) {
    // If standard DNS failed / got ISP-blocked on any MangaDex host, resolve clean IP via DoH and retry
    if (isMangaDexHost(hostname)) {
      const dohIp = await resolveViaDoH(hostname);
      if (dohIp && dohIp !== cachedIp) {
        return await openImageStream(imageUrl, { overrideIp: dohIp });
      }
      if (hostname === "uploads.mangadex.org") {
        for (const fallbackEdgeIp of MANGADEX_EDGE_IPS) {
          if (fallbackEdgeIp !== cachedIp && fallbackEdgeIp !== dohIp) {
            try {
              const res = await openImageStream(imageUrl, { overrideIp: fallbackEdgeIp });
              dohIpCache.set(hostname, { ip: fallbackEdgeIp, expiresAt: Date.now() + CACHE_TTL_MS });
              return res;
            } catch {
              // continue trying next edge IP
            }
          }
        }
      }
    }

    // Comick mirror fallback
    if (imageUrl.includes("meo3.comick.pictures")) {
      const mirrorUrl = imageUrl.replace("meo3.comick.pictures", "meo.comick.pictures");
      return await openImageStream(mirrorUrl);
    }

    throw firstErr;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const imageUrl = searchParams.get("url");
  const fallbackUrl = searchParams.get("fallback");

  if (!imageUrl) {
    return new NextResponse("Missing url parameter", { status: 400 });
  }

  const candidates = fallbackUrl && fallbackUrl !== imageUrl ? [imageUrl, fallbackUrl] : [imageUrl];

  for (const candidateUrl of candidates) {
    try {
      const result = await fetchImageResilient(candidateUrl);
      const responseHeaders: Record<string, string> = {
        "Content-Type": result.contentType,
        "Cache-Control": "public, max-age=604800, immutable",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET",
      };
      if (result.contentLength) {
        responseHeaders["Content-Length"] = result.contentLength;
      }

      return new NextResponse(result.stream, {
        status: 200,
        headers: responseHeaders,
      });
    } catch {
      // Try next candidate URL (e.g. fallback Data Saver or original cover)
    }
  }

  // Fallback SVG is explicitly non-cacheable so transient timeouts never stick in browser cache
  return new NextResponse(FALLBACK_SVG, {
    status: 200,
    headers: FALLBACK_HEADERS,
  });
}
