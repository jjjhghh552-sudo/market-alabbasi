export default async function handler(req, res) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!supabaseUrl || !secretKey) {
    return res.status(500).json({ error: "إعدادات Supabase غير مكتملة في Vercel" });
  }

  const endpoint = `${supabaseUrl.replace(/\/$/, "")}/rest/v1/market_state`;
  const headers = {
    apikey: secretKey,
    "Content-Type": "application/json"
  };

  try {
    if (req.method === "GET") {
      const response = await fetch(`${endpoint}?id=eq.1&select=data&limit=1`, { headers });
      const rows = await response.json();
      if (!response.ok) return res.status(response.status).json({ error: "تعذر قراءة بيانات المتجر" });
      return res.status(200).json({ data: rows?.[0]?.data || null });
    }

    if (req.method === "POST") {
      if (!adminPassword || req.headers["x-admin-password"] !== adminPassword) {
        return res.status(401).json({ error: "كلمة مرور الإدارة غير صحيحة على الخادم" });
      }
      const data = req.body?.data;
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return res.status(400).json({ error: "بيانات المتجر غير صالحة" });
      }
      const response = await fetch(`${endpoint}?on_conflict=id`, {
        method: "POST",
        headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ id: 1, data, updated_at: new Date().toISOString() })
      });
      if (!response.ok) {
        const details = await response.text();
        console.error("Supabase upsert failed:", details);
        return res.status(502).json({ error: "تعذر حفظ البيانات في Supabase" });
      }
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    console.error("Store API error:", error);
    return res.status(500).json({ error: "حدث خطأ أثناء الاتصال بقاعدة البيانات" });
  }
}
