// Vues fixes du centre et de l'épaule : node tests/planche.mjs [largeur] [hauteur] [ids…]
import { chromium } from 'playwright';
const [w = 1440, h = 900, ...ids] = process.argv.slice(2), nav = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] }), p = await nav.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => console.log('PAGE', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
await p.goto('http://127.0.0.1:5320/?salle=essai-planche&prof'); await p.waitForSelector('#demarrer:not(:disabled)'); await p.waitForTimeout(1600);
await p.screenshot({ path: 'tests/captures/p-dessus.jpg', type: 'jpeg', quality: 85 });
await p.evaluate(() => { const { rig } = window.__g20.monde, maj = rig.maj.bind(rig); rig.maj = (dt) => { for (let i = 0; i < 5; i++) maj(dt); }; });
await p.click('#demarrer'); await p.waitForFunction(() => document.body.dataset.etat === 'orbite');
for (const l of [0, 1.57, 3.14, 4.71]) { await p.evaluate((x) => { window.__g20.monde.rig.lacet = x; }, l); await p.waitForTimeout(500); await p.screenshot({ path: `tests/captures/p-orb${Math.round(l)}.jpg`, type: 'jpeg', quality: 85 }); }
for (const id of ids) {
  await p.evaluate((x) => { const g = window.__g20; g.choisir(g.monde.persos.find((q) => q.id === x).i); }, id);
  await p.waitForFunction(() => document.body.dataset.etat === 'siege'); await p.waitForTimeout(3300); await p.evaluate(() => document.querySelector('#suite').click()); await p.waitForTimeout(300);
  await p.screenshot({ path: `tests/captures/p-${id}.jpg`, type: 'jpeg', quality: 88 });
  await p.evaluate(() => window.__g20.revenir()); await p.waitForFunction(() => document.body.dataset.etat === 'orbite');
}
await nav.close();
