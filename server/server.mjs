import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";
import { handleOrders } from "./orders.js";
import { findPage, pageTags } from "../src/pages.js";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const distRoot = path.join(projectRoot, "dist");
// Port 4173 is used by the legacy e-commerce site in this workspace.
const port = Number(process.env.PORT || 4174);
// The site's public address, e.g. https://example.com. Pictures in shared links need it.
const siteUrl = (process.env.SITE_URL || "").replace(/\/$/, "");
const contentTypes = {
  ".avif": "image/avif",
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".glb": "model/gltf-binary",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
const compressible = new Set([".css", ".html", ".js", ".json", ".svg", ".txt"]);
const compress = {
  br: (data) => promisify(brotliCompress)(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }),
  gzip: (data) => promisify(gzip)(data, { level: 9 }),
};
const smallFiles = new Map(); // compressed copies, so each file is squeezed once

function pickEncoding(req) {
  const accepted = String(req.headers["accept-encoding"] || "");
  return ["br", "gzip"].find((name) => new RegExp(`\\b${name}\\b(?!\\s*;\\s*q=0(\\.0*)?(,|$))`).test(accepted));
}

async function sendText(req, res, status, data, headers, cacheKey) {
  const encoding = data.length > 1024 ? pickEncoding(req) : null;
  let body = data;
  if (encoding) {
    const key = cacheKey && `${encoding}:${cacheKey}`;
    body = (key && smallFiles.get(key)) || await compress[encoding](data);
    if (key) smallFiles.set(key, body);
    headers["Content-Encoding"] = encoding;
  }
  res.writeHead(status, { ...headers, Vary: "Accept-Encoding", "Content-Length": body.length });
  res.end(req.method === "HEAD" ? undefined : body);
}

async function sendFile(req, res, file, info, pathname) {
  const type = path.extname(file).toLowerCase();
  const etag = `"${info.size.toString(36)}-${Math.round(info.mtimeMs).toString(36)}"`;
  const headers = {
    "Content-Type": contentTypes[type] || "application/octet-stream",
    // Files in /assets/ get a new name whenever they change, so they can be kept for good
    "Cache-Control": pathname.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "public, max-age=86400",
    ETag: etag,
    "X-Content-Type-Options": "nosniff",
  };
  if (req.headers["if-none-match"]?.split(/,\s*/).some((tag) => tag.replace(/^W\//, "") === etag)) {
    res.writeHead(304, headers);
    return res.end();
  }
  if (compressible.has(type)) return sendText(req, res, 200, await readFile(file), headers, `${file}:${etag}`);

  // Videos ask for one part at a time
  headers["Accept-Ranges"] = "bytes";
  let start = 0;
  let end = info.size - 1;
  let status = 200;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  if (range && (range[1] || range[2]) && (!req.headers["if-range"] || req.headers["if-range"] === etag)) {
    start = range[1] ? Number(range[1]) : Math.max(0, info.size - Number(range[2]));
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
    if (start > end) {
      res.writeHead(416, { "Content-Range": `bytes */${info.size}` });
      return res.end();
    }
    status = 206;
    headers["Content-Range"] = `bytes ${start}-${end}/${info.size}`;
  }
  headers["Content-Length"] = info.size ? end - start + 1 : 0;
  res.writeHead(status, headers);
  if (req.method === "HEAD" || !info.size) return res.end();
  const stream = createReadStream(file, { start, end });
  stream.on("error", () => res.destroy());
  res.on("close", () => stream.destroy());
  return stream.pipe(res);
}

const sendPlain = (res, status, text, headers = {}) => {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff", ...headers });
  res.end(text);
};

async function answer(req, res) {
  if (await handleOrders(req, res)) return undefined;
  if (req.method !== "GET" && req.method !== "HEAD") return sendPlain(res, 405, "Method not allowed", { Allow: "GET, HEAD" });

  const target = req.url || "/";
  let pathname;
  try {
    pathname = decodeURIComponent(target.split(/[?#]/)[0]);
  } catch {
    return sendPlain(res, 400, "Bad request");
  }
  if (!pathname.startsWith("/") || pathname.includes("\0")) return sendPlain(res, 400, "Bad request");

  const file = path.resolve(distRoot, `.${pathname}`);
  if (file !== distRoot && !file.startsWith(`${distRoot}${path.sep}`)) return sendPlain(res, 403, "Forbidden");
  if (path.basename(file) !== "index.html") {
    const info = await stat(file).catch(() => null);
    if (info?.isFile()) return sendFile(req, res, file, info, pathname);
    // A missing picture or script is an error, not a page
    if (path.extname(pathname)) return sendPlain(res, 404, "Not found");
  }

  const page = findPage(pathname === "/index.html" ? "/" : target);
  let html;
  try {
    html = await readFile(path.join(distRoot, "index.html"), "utf8");
  } catch {
    return sendPlain(res, 503, "Build the site first with npm run build.");
  }
  // A function, so a "$" in the text is never treated as a pattern
  html = html.replace(/<!-- page-info -->[\s\S]*?<!-- \/page-info -->/, () => pageTags(page, siteUrl));
  return sendText(req, res, page.page === "missing" ? 404 : 200, Buffer.from(html), {
    "Content-Type": contentTypes[".html"],
    "Cache-Control": "no-cache",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  });
}

const server = createServer((req, res) => {
  answer(req, res).catch((error) => {
    console.error("Request failed:", error);
    if (res.headersSent) res.destroy();
    else sendPlain(res, 500, "Something went wrong");
  });
});

server.listen(port, () => {
  console.log(`The Outfit Co server is listening on http://localhost:${port}`);
});
