export interface Env {
  DB: D1Database;
  CONTROL_TOKEN: string;
  APP_NAME?: string;
  API_VERSION?: string;
}

type JsonObject = Record<string, unknown>;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" }
  });

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "content-type,authorization"
};

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders)) headers.set(key, value);
  return new Response(response.body, { status: response.status, headers });
}

function authorized(request: Request, env: Env): boolean {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  return Boolean(env.CONTROL_TOKEN && token && token === env.CONTROL_TOKEN);
}

function validText(value: unknown, max = 100): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

async function readBody(request: Request): Promise<JsonObject | null> {
  try {
    const value: unknown = await request.json();
    return value && typeof value === "object" && !Array.isArray(value)
      ? value as JsonObject : null;
  } catch {
    return null;
  }
}

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";

  if (request.method === "OPTIONS") return new Response(null, { status: 204 });

  if (path === "/" && request.method === "GET") {
    return json({
      app: env.APP_NAME || "ASHIRU DISTRIBUTED MINING",
      version: env.API_VERSION || "0.1.0",
      status: "online",
      endpoints: ["/api/health", "/api/workers", "/api/dashboard"]
    });
  }

  if (path === "/api/health" && request.method === "GET") {
    return json({ status: "ok", database: "configured", time: new Date().toISOString() });
  }

  if (!authorized(request, env)) {
    return json({ error: "Unauthorized. Supply a valid Bearer token." }, 401);
  }

  if (path === "/api/workers" && request.method === "GET") {
    const result = await env.DB.prepare(
      "SELECT id, name, provider, compute_type, status, gpu_name, vram_mb, last_seen_at, created_at FROM workers ORDER BY created_at DESC"
    ).all();
    return json({ workers: result.results });
  }

  if (path === "/api/workers/register" && request.method === "POST") {
    const body = await readBody(request);
    if (!body || !validText(body.id, 80) || !validText(body.name, 100)) {
      return json({ error: "id and name are required strings." }, 400);
    }
    const provider = validText(body.provider, 100) ? body.provider : "self-hosted";
    const computeType = validText(body.compute_type, 40) ? body.compute_type : "general";
    const gpuName = validText(body.gpu_name, 120) ? body.gpu_name : null;
    const vram = Number.isInteger(body.vram_mb) && Number(body.vram_mb) >= 0
      ? Number(body.vram_mb) : null;

    await env.DB.prepare(
      `INSERT INTO workers (id, name, provider, compute_type, gpu_name, vram_mb, status, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?, 'online', CURRENT_TIMESTAMP)
       ON CONFLICT(id) DO UPDATE SET name=excluded.name, provider=excluded.provider,
       compute_type=excluded.compute_type, gpu_name=excluded.gpu_name,
       vram_mb=excluded.vram_mb, status='online', last_seen_at=CURRENT_TIMESTAMP`
    ).bind(body.id, body.name, provider, computeType, gpuName, vram).run();

    return json({ success: true, worker_id: body.id });
  }

  if (path === "/api/workers/heartbeat" && request.method === "POST") {
    const body = await readBody(request);
    if (!body || !validText(body.id, 80)) return json({ error: "Worker id is required." }, 400);

    const result = await env.DB.prepare(
      "UPDATE workers SET status='online', last_seen_at=CURRENT_TIMESTAMP WHERE id=?"
    ).bind(body.id).run();

    if (!result.meta.changes) return json({ error: "Worker not found." }, 404);
    return json({ success: true, worker_id: body.id, status: "online" });
  }

  if (path === "/api/dashboard" && request.method === "GET") {
    const [workers, tasks, metrics] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status='online' THEN 1 ELSE 0 END) AS online FROM workers").first(),
      env.DB.prepare("SELECT status, COUNT(*) AS total FROM tasks GROUP BY status").all(),
      env.DB.prepare("SELECT COUNT(*) AS total_metrics FROM worker_metrics").first()
    ]);
    return json({ workers, tasks: tasks.results, metrics });
  }

  if (path === "/api/metrics" && request.method === "POST") {
    const body = await readBody(request);
    if (!body || !validText(body.worker_id, 80) || !validText(body.metric_name, 60)
      || typeof body.value !== "number" || !Number.isFinite(body.value)) {
      return json({ error: "worker_id, metric_name and numeric value are required." }, 400);
    }
    const worker = await env.DB.prepare("SELECT id FROM workers WHERE id=?").bind(body.worker_id).first();
    if (!worker) return json({ error: "Worker not found." }, 404);

    await env.DB.prepare(
      "INSERT INTO worker_metrics (worker_id, metric_name, metric_value, unit) VALUES (?, ?, ?, ?)"
    ).bind(body.worker_id, body.metric_name, body.value,
      validText(body.unit, 20) ? body.unit : null).run();
    return json({ success: true });
  }

  return json({ error: "Not found." }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return withCors(await route(request, env));
    } catch (error) {
      console.error("API error", error);
      return withCors(json({ error: "Internal server error." }, 500));
    }
  }
};
