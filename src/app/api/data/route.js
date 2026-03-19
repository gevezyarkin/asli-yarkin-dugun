// src/app/api/data/route.js
// Veri okuma ve yazma için API endpoint
// JSONBin.io kullanarak ücretsiz bulut veritabanı

const JSONBIN_URL = `https://api.jsonbin.io/v3/b/${process.env.JSONBIN_BIN_ID}`;
const HEADERS = {
  'Content-Type': 'application/json',
  'X-Master-Key': process.env.JSONBIN_API_KEY,
};

export async function GET() {
  try {
    const res = await fetch(JSONBIN_URL + '/latest', { headers: HEADERS, cache: 'no-store' });
    const json = await res.json();
    return Response.json(json.record || { guests: [], floor: null, template: null });
  } catch (e) {
    return Response.json({ guests: [], floor: null, template: null });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    // Önce mevcut veriyi al
    const getRes = await fetch(JSONBIN_URL + '/latest', { headers: HEADERS, cache: 'no-store' });
    const current = await getRes.json();
    const existing = current.record || { guests: [], floor: null, template: null };
    // Birleştir ve kaydet
    const merged = { ...existing, ...body };
    await fetch(JSONBIN_URL, {
      method: 'PUT',
      headers: HEADERS,
      body: JSON.stringify(merged),
    });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ ok: false, error: e.message }, { status: 500 });
  }
}
