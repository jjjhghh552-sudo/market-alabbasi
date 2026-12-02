// Vercel serverless API. Keep SUPABASE_SECRET_KEY in Vercel only.
export default async function handler(req, res) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !secretKey) {
    return res.status(500).json({ error: "Missing SUPABASE_URL or SUPABASE_SECRET_KEY in Vercel environment variables" });
  }

  const base = supabaseUrl.replace(/\/+$/, "");
  const endpoint = base + "/rest/v1/market_state";
  const headers = {
    "apikey": secretKey,
    "Authorization": "Bearer " + secretKey,
    "Accept": "application/json"
  };

  try {
    if (req.method === "GET") {
      const upstream = await fetch(endpoint + "?select=data&id=eq.1", {
        method: "GET",
        headers: { ...headers, "Cache-Control": "no-cache" }
      });
      const body = await upstream.text();
      if (!upstream.ok) return res.status(upstream.status).send(body);
      const rows = body ? JSON.parse(body) : [];
      return res.status(200).json({ data: rows.length ? rows[0].data : null });
    }

    if (req.method === "POST") {
      const data = req.body;
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return res.status(400).json({ error: "Expected a JSON object" });
      }
      const upstream = await fetch(endpoint + "?on_conflict=id", {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
          "Prefer": "resolution=merge-duplicates,return=minimal"
        },
        body: JSON.stringify({ id: 1, data, updated_at: new Date().toISOString() })
      });
      const body = await upstream.text();
      if (!upstream.ok) return res.status(upstream.status).send(body);
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    return res.status(500).json({ error: "Supabase request failed", detail: error.message });
  }
}
