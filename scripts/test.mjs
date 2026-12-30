import { build, toExalted } from './fetch-prices.mjs'; import assert from 'node:assert';
const mk = (n, v) => ({ core: { items: [{ id: 'divine', name: 'Divine Orb' }, { id: 'exalted', name: 'Exalted Orb' }], rates: { exalted: 362.6, chaos: 18.57 }, primary: 'divine', secondary: 'chaos' }, items: n.map((x, i) => ({ id: 'i' + i, name: x })), lines: n.map((x, i) => ({ id: 'i' + i, primaryValue: v })) });
assert.equal(toExalted(mk(['Omen of Whittling'], 5.9)).out['Omen of Whittling'], 2140);
const names = Array.from({ length: 60 }, (_, i) => 'Item ' + i), ok = u => u.endsWith('/leagues') ? [{ id: 'L 1' }] : mk(names, .5);
const d = await build(ok); assert.equal(d.league, 'L 1'); assert.equal(d.prices['Divine Orb'], 362.6); assert.equal(d.prices['Exalted Orb'], 1);
const part = await build(u => { if (/type=Breach/.test(u)) throw new Error('x'); return ok(u); }); assert.deepEqual(part.failed, ['Breach']);
await assert.rejects(build(u => { if (/type=Currency/.test(u)) throw new Error('x'); return ok(u); })); console.log('ok');
