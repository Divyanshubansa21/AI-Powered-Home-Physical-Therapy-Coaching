import { createServer } from "node:https";
import { createServer as createHttpServer } from "node:http";
import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { randomBytes } from "node:crypto";
import path from "node:path";
import next from "next";

const [address, certDir] = process.argv.slice(2);
const port = 3443;
const origin = `https://${address}:${port}`;
const token = randomBytes(18).toString("base64url");
const cookie = "__Host-physio=" + token;
const installAssets = new Set(["/manifest.webmanifest", "/app-192.png", "/app-512.png", "/app-maskable.png", "/sw.js"]);
const download = path.resolve("../release/Physio-Coach.apk");
const standaloneAssets = new Set();
// Serve just the files that shipped in the standalone app.
function collectFiles(folder, prefix) {
  for (const item of readdirSync(folder, { withFileTypes: true })) {
    const url = prefix + "/" + item.name;
    if (item.isDirectory()) collectFiles(path.join(folder, item.name), url);
    else if (item.isFile()) standaloneAssets.add(url);
  }
}
if (existsSync("public/standalone")) collectFiles("public/standalone", "/standalone");
const authorized = req => req.headers.cookie?.split(/;\s*/).includes(cookie);

// Route upgrades to Next only after checking the phone session and origin.
const nextServer = createHttpServer();
const app = next({ dev: false, hostname: address, port, httpServer: nextServer });
await app.prepare();
const handle = app.getRequestHandler();
const server = createServer({
  cert: readFileSync(path.join(certDir, "server.pem")),
  key: readFileSync(path.join(certDir, "server.key")),
}, (req, res) => {
  if (req.url === "/download/Physio-Coach.apk" && ["GET", "HEAD"].includes(req.method) && existsSync(download)) {
    res.writeHead(200, { "Content-Type": "application/vnd.android.package-archive",
      "Content-Disposition": 'attachment; filename="Physio-Coach.apk"', "Content-Length": statSync(download).size });
    if (req.method === "HEAD") res.end();
    else createReadStream(download).on("error", () => res.destroy()).pipe(res);
    return;
  }
  if (req.url === "/join/" + token && req.method === "GET") {
    res.writeHead(303, {
      Location: "/", "Set-Cookie": cookie + "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=2592000",
      "Referrer-Policy": "no-referrer", "Cache-Control": "no-store",
    }).end();
    return;
  }
  if ((!authorized(req) && !installAssets.has(req.url) && !standaloneAssets.has(req.url)) || !["GET", "HEAD"].includes(req.method)) {
    res.writeHead(403).end("Open the private phone link from the PC launcher.");
    return;
  }
  handle(req, res);
});

server.on("upgrade", (req, socket, head) => {
  if (!authorized(req) || req.headers.origin !== origin ||
      !["/api/workout/squat", "/api/workout/bicep-curl"].includes(req.url)) {
    socket.destroy();
    return;
  }
  // The loopback API accepts the desktop dashboard origin. The phone origin
  // and session cookie have already been checked at this private entrance.
  req.headers.origin = "http://localhost:3000";
  if (!nextServer.emit("upgrade", req, socket, head)) socket.destroy();
});

server.listen(port, address, () => {
  console.log(`Private phone link: ${origin}/join/${token}`);
  if (standaloneAssets.size) console.log(`iPhone offline setup: ${origin}/standalone/index.html`);
  if (existsSync(download)) console.log(`Android APK: ${origin}/download/Physio-Coach.apk`);
});
