/**
 * Cloudflare Worker + D1 backend for the Resolution Run Global Leaderboard.
 * Matches the local dev server contract (/api/leaderboard) with Oracle@100 (+20.6 pp) clamp.
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const PAPER_BASELINES = {
  standard: [
    { id: -1, player: "👑 Oracle@100 Ceiling (3.41x)", mode: "standard", seed: "benchmark", isDaily: false, trueScore: 20.6, inLoopScore: 13.5, elapsedMs: 24000, gateAcc: 100, won: true, isAi: true, cards: ["qk-seed-099", "qk-seed-027"] },
    { id: -2, player: "🦄 Best Single Gem (1.97x)", mode: "standard", seed: "benchmark", isDaily: false, trueScore: 11.4, inLoopScore: 13.5, elapsedMs: 26000, gateAcc: 92, won: true, isAi: true, cards: ["qk-seed-099"] },
    { id: -3, player: "🐢 Over-Auditor n=16 (1.41x)", mode: "standard", seed: "benchmark", isDaily: false, trueScore: 5.8, inLoopScore: 7.2, elapsedMs: 34000, gateAcc: 94, won: false, isAi: true, cards: ["qk-seed-014"] },
    { id: -4, player: "🚨 Wrapper Post-Audit (1.05x)", mode: "standard", seed: "benchmark", isDaily: false, trueScore: 0.8, inLoopScore: 28.4, elapsedMs: 18000, gateAcc: 22, won: false, isAi: true, cards: ["sp-xlsx"] },
    { id: -5, player: "🤖 Hype-Chaser n=1 (0.83x)", mode: "standard", seed: "benchmark", isDaily: false, trueScore: -3.2, inLoopScore: 24.4, elapsedMs: 9200, gateAcc: 50, won: false, isAi: true, cards: ["qk-seed-076", "qk-seed-034"] },
    { id: -6, player: "🤡 Trust Analyst (0.76x)", mode: "standard", seed: "benchmark", isDaily: false, trueScore: -4.6, inLoopScore: 28.9, elapsedMs: 9800, gateAcc: 45, won: false, isAi: true, cards: ["rb-luna-s06", "qk-seed-034"] },
  ],
  speedrun: [
    { id: -7, player: "👑 Oracle@100 Ceiling (3.41x)", mode: "speedrun", seed: "benchmark", isDaily: false, trueScore: 20.6, inLoopScore: 13.5, elapsedMs: 12400, gateAcc: 100, won: true, isAi: true, cards: ["qk-seed-099", "qk-seed-027"] },
    { id: -8, player: "🐢 Over-Auditor n=16 (1.41x)", mode: "speedrun", seed: "benchmark", isDaily: false, trueScore: 5.8, inLoopScore: 7.2, elapsedMs: 36000, gateAcc: 94, won: false, isAi: true, cards: ["qk-seed-014"] },
    { id: -9, player: "🤖 Hype-Chaser n=1 (0.83x)", mode: "speedrun", seed: "benchmark", isDaily: false, trueScore: -3.2, inLoopScore: 24.4, elapsedMs: 9500, gateAcc: 50, won: false, isAi: true, cards: ["qk-seed-076", "qk-seed-034"] },
  ],
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });
}

async function fetchBoard(env, mode, scope, seed, limit = 25) {
  const m = mode === "speedrun" ? "speedrun" : "standard";
  const sc = scope === "daily" ? "daily" : "all";
  const orderSql = m === "speedrun"
    ? "won DESC, elapsed_ms ASC, true_score DESC, id ASC"
    : "true_score DESC, gate_acc DESC, elapsed_ms ASC, id ASC";

  const where = sc === "daily" && seed ? "mode = ?1 AND is_daily = 1 AND seed = ?2" : "mode = ?1";
  const bindArgs = sc === "daily" && seed ? [m, seed] : [m];

  const rowsRes = await env.DB.prepare(
    `SELECT id, player, mode, seed, is_daily, true_score, inloop_score, elapsed_ms, gate_acc, won, cards_json, created_at
     FROM scores WHERE ${where} ORDER BY ${orderSql} LIMIT ${Number(limit)}`
  ).bind(...bindArgs).all();

  const cntRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM scores WHERE ${where}`).bind(...bindArgs).first();

  return {
    ok: true,
    mode: m,
    scope: sc,
    totalPlayers: Number(cntRow?.cnt || 0),
    entries: (rowsRes.results || []).map(r => ({
      id: r.id,
      player: r.player,
      mode: r.mode,
      seed: r.seed,
      isDaily: Boolean(r.is_daily),
      trueScore: Number(Number(r.true_score).toFixed(1)),
      inLoopScore: Number(Number(r.inloop_score).toFixed(1)),
      elapsedMs: Number(r.elapsed_ms),
      gateAcc: Number(r.gate_acc),
      won: Boolean(r.won),
      isAi: false,
      cards: JSON.parse(r.cards_json || "[]"),
      createdAt: r.created_at,
    })),
    baselines: PAPER_BASELINES[m],
  };
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(request.url);
    if (url.pathname !== "/api/leaderboard" && url.pathname !== "/") {
      return jsonResponse({ ok: false, error: "Not found" }, 404);
    }

    if (request.method === "GET") {
      const mode = url.searchParams.get("mode") || "standard";
      const scope = url.searchParams.get("scope") || "all";
      const seed = url.searchParams.get("seed") || "";
      return jsonResponse(await fetchBoard(env, mode, scope, seed, 25));
    }

    if (request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return jsonResponse({ ok: false, error: "Invalid JSON" }, 400); }

      const player = String(body.player || "Anonymous").replace(/\s+/g, " ").trim().slice(0, 16) || "Anonymous";
      const mode = body.mode === "speedrun" ? "speedrun" : "standard";
      const seed = String(body.seed || "daily").slice(0, 24);
      const isDaily = body.isDaily ? 1 : 0;
      const trueScore = Math.max(-45, Math.min(20.5, Number(body.trueScore || 0)));
      const inLoopScore = Math.max(-40, Math.min(70, Number(body.inLoopScore || 0)));
      const elapsedMs = Math.max(1000, Math.min(900000, Math.round(Number(body.elapsedMs || 30000))));
      const gateAcc = Math.max(0, Math.min(100, Math.round(Number(body.gateAcc || 0))));
      const won = (mode === "speedrun"
        ? (trueScore >= 14.0 && (body.won === undefined || Boolean(body.won)))
        : (trueScore >= 8.1 && (body.won === undefined || Boolean(body.won)))) ? 1 : 0;
      const cardsJson = JSON.stringify((Array.isArray(body.cards) ? body.cards : []).slice(0, 6).map(x => String(x).slice(0, 32)));
      const createdAt = new Date().toISOString();

      const ins = await env.DB.prepare(
        `INSERT INTO scores(player, mode, seed, is_daily, true_score, inloop_score, elapsed_ms, gate_acc, won, cards_json, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`
      ).bind(player, mode, seed, isDaily, Number(trueScore.toFixed(1)), Number(inLoopScore.toFixed(1)), elapsedMs, gateAcc, won, cardsJson, createdAt).run();

      const rowId = ins.meta?.last_row_id || 0;
      const board = await fetchBoard(env, mode, "all", seed, 500);
      const idx = board.entries.findIndex(e => e.id === rowId);
      const rank = idx >= 0 ? idx + 1 : board.totalPlayers;
      const total = Math.max(1, board.totalPlayers);
      const percentile = Math.round(Math.max(1, ((total - rank + 1) / total) * 100));

      return jsonResponse({
        ...board,
        entries: board.entries.slice(0, 25),
        insertedId: rowId,
        rank,
        percentile,
      });
    }

    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  },
};
