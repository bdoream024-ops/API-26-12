import http from "node:http";
import { Readable } from "node:stream";

const {
  UPSTREAM_KEY = "sk-2U9Qqz1mVYN0DAiSFVBXLsQL8fE54H0ReJnPihiMlftZ3JF6",
  PROXY_KEY = "px-c9m96a4e856vf0ab777240ccd8153me650be7c3a64a88ff7",
  UPSTREAM_URL = "https://bansos.gratis/v1",
  DEFAULT_MODEL = "qwen4-max",
  EXPIRES_AT = "2026-12-26T14:30:00+07:00",
  PORT = 3000,
} = process.env;

if (!UPSTREAM_KEY || !PROXY_KEY) {
  console.error("Thiếu UPSTREAM_KEY hoặc PROXY_KEY");
  process.exit(1);
}

const MODELS = ["qwen4-max","kimi-k3.1-pro","glm-5.4","minimax-m4","deepseek-v4.1-flash-1017","deepseek-v4.1-flash-1214"];

const json = (res, code, data) => {
  res.writeHead(code, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
};

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 2_000_000) throw Object.assign(new Error("Body quá lớn"), { status: 413 });
    chunks.push(c);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString() || "{}"); }
  catch { throw Object.assign(new Error("JSON không hợp lệ"), { status: 400 }); }
}

async function forward(res, path, body) {
  const r = await fetch(UPSTREAM_URL + path, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${UPSTREAM_KEY}`, "content-type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(300_000),
  });
  res.writeHead(r.status, { "content-type": r.headers.get("content-type") || "application/json" });
  if (!r.body) return res.end();
  Readable.fromWeb(r.body).on("error", () => res.destroy()).pipe(res);
}

http.createServer(async (req, res) => {
  res.setHeader("access-control-allow-origin", "*");
  res.setHeader("access-control-allow-headers", "authorization, content-type");
  res.setHeader("access-control-allow-methods", "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }

  try {
    const path = new URL(req.url, "http://x").pathname.replace(/^\/v1(?=\/)/, "");
    if (path === "/" || path === "/health") return json(res, 200, { ok: true });
    if (EXPIRES_AT && Date.now() >= Date.parse(EXPIRES_AT)) return json(res, 403, { error: "Key đã hết hạn" });
    if (req.headers.authorization !== `Bearer ${PROXY_KEY}`) return json(res, 401, { error: "Sai API key" });

    if (req.method === "GET" && path === "/models") return json(res, 200, { object: "list", data: MODELS.map(id => ({ id, object: "model", owned_by: "DEVALLTIME" })) });

    if (req.method === "POST" && (path === "/chat" || path === "/chat/completions")) {
      const b = await readBody(req);
      if (!b.messages && b.message) {
        b.messages = [{ role: "user", content: b.message }];
        delete b.message;
      }
      if (!b.messages) return json(res, 400, { error: "Cần 'message' hoặc 'messages'" });
      b.model ||= DEFAULT_MODEL;
      return await forward(res, "/chat/completions", b);
    }
    json(res, 404, { error: "Không tìm thấy" });
  } catch (e) {
    console.error(e.message);
    if (res.headersSent) return res.destroy();
    json(res, e.status || 502, { error: e.status ? e.message : "Lỗi upstream" });
  }
}).listen(PORT, () => console.log("Chạy ở port " + PORT));
