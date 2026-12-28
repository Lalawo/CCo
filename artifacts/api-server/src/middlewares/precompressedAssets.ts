import type { RequestHandler } from "express";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

const TYPES: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
};

/**
 * Points a request for /assets/x.js at the x.js.br or x.js.gz written by the web build, when the browser
 * accepts it. express.static then sends that file. Without such a copy the request is left alone.
 */
export function precompressedAssets(root: string): RequestHandler {
  const dir = path.join(root, "assets");
  const copies = new Set(existsSync(dir) ? readdirSync(dir).filter((name) => /\.(br|gz)$/.test(name)) : []);
  return (req, res, next) => {
    if ((req.method !== "GET" && req.method !== "HEAD") || !req.path.startsWith("/assets/")) return next();
    const name = req.path.slice("/assets/".length);
    const type = TYPES[path.extname(name)];
    if (!type || !(copies.has(`${name}.br`) || copies.has(`${name}.gz`))) return next();
    res.vary("Accept-Encoding");
    const [encoding, extension] = copies.has(`${name}.br`) && req.acceptsEncodings("br") ? ["br", ".br"]
      : copies.has(`${name}.gz`) && req.acceptsEncodings("gzip") ? ["gzip", ".gz"] : [];
    if (!encoding) return next();
    req.url = `/assets/${name}${extension}`;
    res.setHeader("Content-Encoding", encoding);
    res.setHeader("Content-Type", type);
    next();
  };
}
