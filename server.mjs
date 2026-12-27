#!/usr/bin/env node
import http from "node:http";
import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT || 4173);
const OPEN = process.argv.includes("--open");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".ico": "image/x-icon",
};

function send(res, status, headers, body) {
  res.writeHead(status, headers);
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://127.0.0.1");

    // Local QA bridge: accepts a report from the local QA harness only.
    if (req.method === "POST" && url.pathname === "/__qa_report") {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 4 * 1024 * 1024) {
          send(res, 413, { "Content-Type": "text/plain; charset=utf-8" }, "Payload Too Large");
          return;
        }
        chunks.push(chunk);
      }
      await writeFile(path.join(ROOT, "qa", "final-report.json"), Buffer.concat(chunks));
      res.writeHead(204, { "Cache-Control": "no-store" });
      res.end();
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      send(res, 405, { Allow: "GET, HEAD", "Content-Type": "text/plain; charset=utf-8" }, "Method Not Allowed");
      return;
    }

    let pathname;
    try { pathname = decodeURIComponent(url.pathname); }
    catch { send(res, 400, { "Content-Type": "text/plain; charset=utf-8" }, "Bad Request"); return; }

    if (pathname.includes("\0")) {
      send(res, 400, { "Content-Type": "text/plain; charset=utf-8" }, "Bad Request");
      return;
    }

    let filePath = path.resolve(ROOT, "." + pathname);
    const relative = path.relative(ROOT, filePath);
    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      send(res, 403, { "Content-Type": "text/plain; charset=utf-8" }, "Forbidden");
      return;
    }

    let fileStat = await stat(filePath).catch(() => null);
    if (fileStat && fileStat.isDirectory()) {
      filePath = path.join(filePath, "index.html");
      fileStat = await stat(filePath).catch(() => null);
    }
    if (!fileStat || !fileStat.isFile()) {
      send(res, 404, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }, "Not found");
      return;
    }

    const data = await readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const headers = {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Content-Length": data.byteLength,
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    };
    if (req.method === "HEAD") {
      res.writeHead(200, headers);
      res.end();
    } else {
      send(res, 200, headers, data);
    }
  } catch (error) {
    console.error(error);
    if (!res.headersSent) send(res, 500, { "Content-Type": "text/plain; charset=utf-8" }, "Internal Server Error");
    else res.end();
  }
});

server.on("error", (error) => {
  if (error && error.code === "EADDRINUSE") {
    const address = "http://" + HOST + ":" + PORT + "/";
    if (OPEN && process.platform === "win32") {
      // Clicking start-preview.cmd while the preview is already running should just open it.
      try {
        const child = spawn("cmd.exe", ["/c", "start", "", address], { detached: true, stdio: "ignore", windowsHide: true });
        child.unref();
        console.log("Preview is already running at " + address + " — opened it in your browser.");
        process.exit(0);
      } catch { /* fall through to the message below */ }
    }
    console.error("Port " + PORT + " is already in use. Try: set PORT=4174 and run again.");
  } else {
    console.error(error);
  }
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  const address = "http://" + HOST + ":" + PORT + "/";
  console.log("風 / OFF THE HOOK — local preview: " + address);
  console.log("Press Ctrl+C to stop.");
  if (OPEN && process.platform === "win32") {
    try {
      const child = spawn("cmd.exe", ["/c", "start", "", address], { detached: true, stdio: "ignore", windowsHide: true });
      child.unref();
    } catch { /* opening the browser is optional */ }
  }
});
