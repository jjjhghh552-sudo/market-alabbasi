export default async function handler(req, res) {
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!base || !key) return res.status(500).json({ error: 'Supabase environment variables are missing' });
  const endpoint = `${base.replace(/\/$/, '')}/rest/v1/market_state`;
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json'
  };
  try {
    if (req.method === 'GET') {
      const response = await fetch(`${endpoint}?id=eq.1&select=data`, { headers, cache: 'no-store' });
      const rows = await response.json();
      if (!response.ok) return res.status(response.status).json({ error: rows.message || 'Supabase read failed' });
      return res.status(200).json({ data: rows?.[0]?.data ?? null });
    }
    if (req.method === 'POST') {
      if (!adminPassword || req.headers['x-admin-password'] !== adminPassword) {
        return res.status(401).json({ error: 'كلمة مرور الإدارة غير صحيحة' });
      }
      const data = req.body?.data;
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return res.status(400).json({ error: 'بيانات غير صالحة' });
      }
      const response = await fetch(`${endpoint}?on_conflict=id`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ id: 1, data, updated_at: new Date().toISOString() })
      });
      if (!response.ok) {
        const message = await response.text();
        return res.status(response.status).json({ error: message || 'Supabase write failed' });
      }
      return res.status(200).json({ ok: true });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    return res.status(500).json({ error: 'Server error' });
  }
}
