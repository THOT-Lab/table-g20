// Parcours complet dans Chrome, à plusieurs : node tests/navigateur.mjs [url]
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
const base = process.argv[2] || 'http://127.0.0.1:5320/', salle = `essai-${Math.random().toString(36).slice(2, 9)}`;
mkdirSync('tests/captures', { recursive: true });
let ko = 0; const verif = (n, c, d = '') => { console.log(`${c ? 'ok ' : 'KO '} ${n} ${d}`); if (!c) ko++; };
const nav = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] }), err = [];
async function ouvrir(nom, o = {}, suffixe = '') {
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 720 }, ...o }), p = await ctx.newPage();
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) err.push(`${nom} : ${m.text().slice(0, 200)}`); }); p.on('pageerror', (e) => err.push(`${nom} PAGE ${e.message}`));
  await p.goto(`${base}?salle=${salle}${suffixe}`); await p.waitForSelector('#demarrer:not(:disabled)'); await p.waitForTimeout(500); return p;
}
const etat = (p, e, ms = 22000) => p.waitForFunction((e) => document.body.dataset.etat === e, e, { timeout: ms });
const entrer = async (p) => { await p.click('#demarrer'); await etat(p, 'orbite'); };
const puce = (p, pays) => p.locator(`#pays button[aria-label^="${pays},"]`);
const [a, b, t, m] = await Promise.all([ouvrir('A'), ouvrir('B'), ouvrir('prof', {}, '&prof'), ouvrir('mobile', { ...devices['iPhone 14'], defaultBrowserType: undefined })]);
await Promise.all([a, b, t, m].map(entrer));

// Rotation, arrêt au survol, reprise.
const lacet = (p) => p.evaluate(() => window.__g20.monde.rig.lacet), bouge = async (p, ms) => { const x = await lacet(p); await p.waitForTimeout(ms); return Math.abs((await lacet(p)) - x); };
await a.mouse.move(640, 60); await a.waitForTimeout(1500); verif('la caméra tourne', (await bouge(a, 1000)) > 0.04);
let q = null; for (let k = 0; k < 40 && !q; k++) { q = await a.evaluate(() => { const { monde } = window.__g20; for (const s of monde.persos) { const e = monde.ecranDe(s.i, 1.0); if (e.devant && Math.abs(e.x - 640) < 120) return { ...e, pays: s.pays, id: s.id }; } return null; }); if (!q) await a.waitForTimeout(300); }
await a.mouse.move(q.x, q.y); await a.waitForTimeout(1600);
verif('le survol arrête la rotation', (await bouge(a, 900)) < 0.004); verif('et affiche le pays', (await a.textContent('#bulle strong')).length > 2, await a.textContent('#bulle strong'));
await a.mouse.move(640, 40); await a.waitForTimeout(1700); verif('la rotation reprend', (await bouge(a, 900)) > 0.03);

// Vol, mesuré image par image.
await a.evaluate(() => { const { rig, cam } = window.__g20.monde, L = []; window.__L = L; let av = null, t0 = 0; const f = (t) => { const c = { p: cam.position.clone(), q: cam.quaternion.clone() }; if (av && rig.etat === 'vol') L.push([t - t0, c.p.distanceTo(av.p), c.q.angleTo(av.q)]); av = c; t0 = t; if (rig.etat !== 'siege') requestAnimationFrame(f); }; requestAnimationFrame(f); });
await puce(a, 'France').click(); await etat(a, 'siege');
const L = await a.evaluate(() => window.__L), dt = L.map((x) => x[0]).sort((x, y) => x - y);
verif('vol fluide', L.length > 60, `${L.length} images, médiane ${dt[dt.length >> 1].toFixed(1)} ms, 95e centile ${dt[Math.floor(dt.length * 0.95)].toFixed(1)} ms ; vitesses max ${(Math.max(...L.map((x) => x[1] / x[0])) * 1000).toFixed(1)} m/s, ${(Math.max(...L.map((x) => x[2] / x[0])) * 57296).toFixed(0)} °/s`);
verif('sans à-coup de rotation', Math.max(...L.map((x) => x[2])) < 0.09);
await a.waitForTimeout(1600); verif('siège confirmé', (await a.textContent('#f-siege')).includes('à vous'));

// Les autres le voient, sans pouvoir le prendre.
await b.waitForTimeout(400); verif('B voit la France prise', (await puce(b, 'France').getAttribute('aria-label')).includes('déjà pris'), await b.textContent('#pris'));
await b.evaluate(() => window.__g20.choisir(13)); await b.waitForTimeout(300); verif('B ne peut pas la prendre', (await b.evaluate(() => document.body.dataset.etat)) === 'orbite' && (await b.isVisible('#avis')));
// Même siège, même instant.
await Promise.all([b.evaluate(() => { window.__g20.choisir(9); }), m.evaluate(() => { window.__g20.choisir(9); })]);
await b.waitForTimeout(3600); const g = await Promise.all([b, m].map((p) => p.evaluate(() => window.__g20.reseau.moi.s)));
verif('conflit : un seul des deux garde la Chine', g.filter((x) => x === 'cn').length === 1, JSON.stringify(g));
await Promise.all([etat(b, g[0] ? 'siege' : 'orbite'), etat(m, g[1] ? 'siege' : 'orbite')]);
if (!g[1]) { await m.waitForTimeout(600); await m.evaluate(() => window.__g20.choisir(7)); await etat(m, 'siege'); }
await m.waitForTimeout(2500); await m.screenshot({ path: 'tests/captures/m-siege.png' });
// Mode enseignant : lecture sans réservation.
await puce(t, 'France').click(); await etat(t, 'siege'); await t.waitForTimeout(500); verif('l’enseignant ouvre une fiche prise', (await t.textContent('#f-siege')).includes('pris par un élève') && (await t.evaluate(() => window.__g20.reseau.moi.s)) === null);
// Les six rubriques, au clavier, et le défilement.
await t.click('#onglet-0'); for (let i = 0; i < 5; i++) await t.keyboard.press('ArrowRight'); verif('onglets au clavier', (await t.getAttribute('#onglet-5', 'aria-selected')) === 'true');
await t.click('#suite'); verif('« Tout afficher » termine l’écriture', (await t.locator('.a-venir').count()) === 0);
// Rechargement : A retrouve son siège.
await a.reload(); await a.waitForSelector('#demarrer:not(:disabled)'); await entrer(a); await etat(a, 'siege', 15000); verif('page rechargée : siège retrouvé', (await a.textContent('#f-pays')) === 'France');
// Rendre le siège.
await a.click('#quitter'); await etat(a, 'orbite'); await b.waitForTimeout(500);
verif('siège rendu : les autres le voient libre', await t.evaluate(() => window.__g20.reseau.libre('fr')));
await a.mouse.move(640, 60); await a.waitForTimeout(1600); verif('la rotation reprend après le retour', (await bouge(a, 900)) > 0.03);
verif('aucune erreur dans la console', err.length === 0, [...new Set(err)].join(' | '));
await nav.close(); console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
