// Planche des 37 figurines, pour juger la ressemblance de silhouette : node tests/visages.mjs
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
mkdirSync('tests/captures', { recursive: true });
const nav = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] }), p = await nav.newPage({ viewport: { width: 900, height: 420 } });
p.on('pageerror', (e) => console.log('PAGE', e.message));
await p.goto('http://127.0.0.1:5320/?salle=essai-visages&prof'); await p.waitForSelector('#demarrer:not(:disabled)');
await p.addStyleTag({ content: 'main,#etat,#bulle{display:none!important}' });
for (let i = 1; i < 37; i += 3) {
  await p.evaluate((i) => { const { rig } = window.__g20.monde; rig.maj = () => { const c = rig.cam, l = Math.PI - (i / 37) * Math.PI * 2; c.position.set(-Math.sin(l) * 2.5, 1.35, -Math.cos(l) * 2.5); c.rotation.set(-0.065, l, 0); c.fov = 15.5; c.updateProjectionMatrix(); c.updateMatrixWorld(); rig.etat = 'orbite'; rig.arret = true; }; }, i);
  await p.waitForTimeout(700); await p.screenshot({ path: `tests/captures/w-${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 85 });
}
await nav.close();
