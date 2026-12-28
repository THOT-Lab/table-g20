// Planche du vol vers un siège (aller et retour) : node tests/film.mjs [id]
import { chromium } from 'playwright';
const id = process.argv[2] || 'us', nav = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] }), p = await nav.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => console.log('PAGE', e.message));
await p.goto('http://127.0.0.1:5320/?salle=essai-film&prof'); await p.waitForSelector('#demarrer:not(:disabled)');
// Le temps est avancé à la main : chaque image est exacte.
await p.evaluate((id) => { const { monde, choisir } = window.__g20, { rig } = monde, maj = rig.maj.bind(rig); let reste = 0; rig.maj = () => { while (reste > 0) { maj(1 / 60); reste--; } }; window.__avance = (n) => { reste = n; }; rig.etat = 'orbite'; rig.fov = 36; window.__i = monde.persos.find((x) => x.id === id).i; rig.lacet = Math.PI - (window.__i / 37) * Math.PI * 2 + 0.3; window.__avance(30); setTimeout(() => choisir(window.__i), 200); }, id);
await p.waitForTimeout(500);
for (let k = 0; k < 12; k++) { await p.evaluate(() => window.__avance(35)); await p.waitForTimeout(130); await p.screenshot({ path: `tests/captures/f-${String(k).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 80 }); }
await nav.close();
