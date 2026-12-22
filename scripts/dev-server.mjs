// Local preview that also runs api/chat: ANTHROPIC_API_KEY=... node scripts/dev-server.mjs
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import chat from "../api/chat.mjs";

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const port = Number(process.env.PORT) || 3057;
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".xml": "application/xml", ".txt": "text/plain" };

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/api/chat") {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 20000) return res.writeHead(413).end();
      }
      try {
        req.body = raw ? JSON.parse(raw) : {};
      } catch {
        return res.writeHead(400).end();
      }
      res.status = (code) => ((res.statusCode = code), res);
      res.json = (data) => (res.setHeader("Content-Type", "application/json"), res.end(JSON.stringify(data)));
      return chat(req, res);
    }
    let file = path.join(root, decodeURIComponent(url.pathname));
    if (url.pathname.endsWith("/")) file += "index.html";
    else if (!path.extname(file)) file += ".html";
    // Never serve anything outside the site, or dot files such as .env.
    const relative = path.relative(root, file);
    if (relative.startsWith("..") || relative.split(path.sep).some((part) => part.startsWith("."))) return res.writeHead(404).end();
    try {
      const data = await readFile(file);
      res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" }).end(data);
    } catch {
      res.writeHead(404).end("Not found");
    }
  })
  .listen(port, "127.0.0.1", () => console.log("http://localhost:" + port));
