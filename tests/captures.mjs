// Captures de contrôle : node tests/captures.mjs [url] [largeur] [hauteur] [préfixe]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const [url = 'http://127.0.0.1:5320/?salle=essai-captures', w = 1440, h = 810, pre = 'v'] = process.argv.slice(2);
mkdirSync('tests/captures', { recursive: true });
const nav = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await nav.newPage({ viewport: { width: +w, height: +h } }); const err = [];
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) err.push(m.text().slice(0, 400)); }); p.on('pageerror', (e) => err.push(`PAGE ${e.message}`));
const cap = (n) => p.screenshot({ path: `tests/captures/${pre}-${n}.jpg`, type: 'jpeg', quality: 86 });
await p.goto(url); await p.waitForSelector('#demarrer:not(:disabled)', { timeout: 30000 }).catch(() => err.push('démarrage impossible')); await p.waitForTimeout(1800); await cap('1-survol');
await p.click('#demarrer'); await p.waitForTimeout(3300); await cap('2-descente'); await p.waitForFunction(() => document.body.dataset.etat === 'orbite', null, { timeout: 25000 }); await p.waitForTimeout(700); await cap('3-orbite');
const survoler = async (id) => { await p.evaluate((id) => { const { monde } = window.__g20; const s = monde.persos.find((x) => x.id === id); monde.rig.lacet = Math.PI - (s.i / 37) * Math.PI * 2 + 0.12; }, id); await p.waitForTimeout(120); const q = await p.evaluate((id) => { const { monde } = window.__g20; return monde.ecranDe(monde.persos.find((x) => x.id === id).i, 1.05); }, id); await p.mouse.move(q.x, q.y); await p.waitForTimeout(1300); return q; };
await survoler('us'); await cap('4-usa'); await survoler('eu'); await cap('5-ue'); await survoler('ae'); await cap('6-emirats');
const q = await survoler('fr'); await cap('7-france');
const c = await p.evaluate(() => { const { monde } = window.__g20; return monde.ecranDe(13, 1.05); }); await p.mouse.click(c.x, c.y);
for (const [t, n] of [[2000, 'a'], [900, 'b'], [900, 'c'], [900, 'd']]) { await p.waitForTimeout(t); await cap(`8${n}-vol`); }
await p.waitForFunction(() => document.body.dataset.etat === 'siege', null, { timeout: 20000 }); await p.waitForTimeout(2500); await cap('9-siege');
await p.click('#onglet-4'); await p.waitForTimeout(5000); await cap('10-ecart');
console.log(JSON.stringify({ err: [...new Set(err)], ligne: await p.textContent('#ligne'), siege: await p.textContent('#f-siege'), ratio: await p.evaluate(() => window.__g20.monde.ratio()), info: await p.evaluate(() => { const i = window.__g20.monde.rendu.info.render; return [i.calls, i.triangles]; }) }, null, 1));
void q; await nav.close();
