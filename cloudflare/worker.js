const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8" }
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, 405);
    }

    if (url.pathname === "/" || url.pathname === "/health") {
      return json({
        status: "ok",
        service: "Brandon's Farming Community API",
        project: "brandon-farming-community",
        role: "public API foundation",
        botHosting: "Render",
        botConnection: "not yet linked",
        timestamp: new Date().toISOString()
      });
    }

    if (url.pathname === "/api/community") {
      return json({
        name: "Brandon's Farming Community",
        tagline: "Real Farming. Big Dreams. One Farm at a Time.",
        discordInvite: "https://discord.gg/N4Q6WVCyhQ",
        simulator: "Farming Simulator 25",
        apiStatus: "online",
        botStatus: "not yet linked"
      });
    }

    return json({ error: "Not found" }, 404);
  }
};