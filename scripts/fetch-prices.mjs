// poe.ninja PoE2 fiyatları -> prices.json. Kullanım: node scripts/fetch-prices.mjs çıktı.json
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const API = 'https://poe.ninja/poe2/api/economy';
const UA = 'ors-craft-tezgahi/1.0 (+https://github.com/mocelph/poe2-yayin)';
const TYPES = ['Currency', 'Abyss', 'Essences', 'SoulCores', 'Idols', 'Runes', 'Ritual', 'Expedition', 'Delirium', 'Breach', 'Verisium', 'Forgemarks'];

const get = async url => {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw Object.assign(new Error(`${r.status} ${url}`), { status: r.status });
      return await r.json();
    } catch (e) { if (i >= 2 || e.status === 404) throw e; await new Promise(s => setTimeout(s, 3000 * (i + 1))); }
  }
};

/** Bir kategoriyi { isim: exalted fiyatı } yapar. */
export function toExalted(o) {
  const core = o.core, rate = core.primary === 'exalted' ? 1 : core.rates?.exalted;
  if (!(rate > 0)) throw new Error('exalted kuru yok');
  const names = Object.fromEntries([...(core.items || []), ...(o.items || [])].map(x => [x.id, x.name])), out = {};
  for (const l of o.lines || []) { const v = l.primaryValue * rate; if (names[l.id] && v > 0 && Number.isFinite(v)) out[names[l.id]] = +v.toPrecision(3); }
  return { out, divine: core.primary === 'divine' ? rate : null };
}

export async function build(fetchJson = get, now = new Date()) {
  const league = (await fetchJson(`${API}/leagues`))[0]?.id; if (!league) throw new Error('lig bulunamadı');
  const prices = {}, failed = []; let divine = null;
  for (const t of TYPES) {
    try { const r = toExalted(await fetchJson(`${API}/exchange/current/overview?league=${encodeURIComponent(league)}&type=${t}`)); Object.assign(prices, r.out); divine ??= r.divine; }
    catch (e) { failed.push(t); console.warn(`${t}: ${e.message}`); }
  }
  if (divine) prices['Divine Orb'] = +divine.toPrecision(4); prices['Exalted Orb'] = 1;
  if (failed.includes('Currency') || Object.keys(prices).length < 50) throw new Error(`yetersiz veri: ${Object.keys(prices).length} fiyat, eksik ${failed}`);
  return { v: 1, league, at: now.toISOString(), source: 'poe.ninja', failed, prices };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const d = await build(); await writeFile(process.argv[2] || 'prices.json', JSON.stringify(d)); console.log(`${d.league}: ${Object.keys(d.prices).length} fiyat`);
}
