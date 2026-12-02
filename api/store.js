export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    return res.status(500).json({ error: "Supabase settings missing" });
  }

  const endpoint = `${url}/rest/v1/market_state`;

  try {
    if (req.method === "GET") {
      const response = await fetch(`${endpoint}?id=eq.1&select=data`);
      const result = await response.json();

      if (!response.ok) return res.status(response.status).json(result);

      return res.status(200).json({
        data: result.length ? result[0].data : null
      });
    }

    if (req.method === "POST") {
      const body = typeof req.body === "string"
        ? JSON.parse(req.body)
        : req.body;

      const data = body.data ?? body;

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": key,
          "Authorization": `Bearer ${key}`,
          "Prefer": "resolution=merge-duplicates,return=representation"
        },
        body: JSON.stringify({ id: 1, data })
      });

      const result = await response.json();

      if (!response.ok) return res.status(response.status).json(result);

      return res.status(200).json({ success: true, data });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
