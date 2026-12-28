// Shows the farm with made-up animals, without T3. node demo.mjs [port]
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const root = path.join(import.meta.dirname, "web/public/farm");
const port = Number(process.argv[2]) || 4791;
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
http
  .createServer((request, response) => {
    let file = path.join(root, decodeURIComponent(request.url.split(/[?#]/)[0]));
    if (file.endsWith(path.sep)) file += "index.html";
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream", "cache-control": "no-cache" });
    fs.createReadStream(file).pipe(response);
  })
  .listen(port, "127.0.0.1", () => console.log(`The farm is at http://127.0.0.1:${port}`));
