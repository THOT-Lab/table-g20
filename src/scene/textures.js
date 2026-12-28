import * as THREE from 'three';

const fichiers = import.meta.glob('/node_modules/flag-icons/flags/4x3/{nl,es,az,vn,kr,mx,br,jp,gb,cn,us,tr,de,fr,pl,ar,id,qa,am,ae,ie,no,ng,kz,eg,ru,sa,eu,in,au,ca,it,afu,uz,ke,fi,sg}.svg', { query: '?url', import: 'default', eager: true });
export const urlDrapeau = Object.fromEntries(Object.entries(fichiers).map(([k, v]) => [k.match(/([a-z]+)\.svg$/)[1], v]));

const alea = (g) => () => { g |= 0; g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export { alea };

export function toile(w, h, dessin, { srgb = true, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dessin(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

export function noyer() {
  const r = alea(7);
  return toile(2048, 512, (x, w, h) => {
    x.fillStyle = '#5b4337'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      const y = r() * h, l = 200 + r() * 1200, x0 = r() * w - 200, s = r();
      x.strokeStyle = s > 0.5 ? `rgba(38,24,18,${0.05 + r() * 0.13})` : `rgba(146,112,88,${0.04 + r() * 0.1})`;
      x.lineWidth = 0.5 + r() * 2.2;
      x.beginPath(); x.moveTo(x0, y);
      x.bezierCurveTo(x0 + l * 0.3, y + (r() - 0.5) * 12, x0 + l * 0.6, y + (r() - 0.5) * 12, x0 + l, y + (r() - 0.5) * 7); x.stroke();
    }
  });
}

/** Sigle « G20 » dessiné pour l'application : lettres à empattements, G étoilé, rubans. */
export function sigle(x, cx, cy, taille, { or = true, ruban = true, couleur } = {}) {
  x.save(); x.translate(cx, cy);
  let f = couleur;
  if (or && !couleur) { f = x.createLinearGradient(0, -taille * 0.5, 0, taille * 0.5); f.addColorStop(0, '#c9a557'); f.addColorStop(0.45, '#a37f35'); f.addColorStop(0.55, '#c2a052'); f.addColorStop(1, '#8b6a28'); }
  x.fillStyle = f; x.textBaseline = 'middle'; x.textAlign = 'center';
  x.font = `700 ${taille}px "Libre Caslon Text", Georgia, serif`;
  x.fillText('G20', 0, 0);
  if (ruban) {
    const L = x.measureText('G20').width;
    x.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      x.strokeStyle = i === 1 ? '#fbf8f2' : '#b63a41'; x.lineWidth = taille * 0.04;
      x.beginPath(); const y = taille * (0.13 + i * 0.045);
      x.moveTo(-L * 0.53, y); x.bezierCurveTo(-L * 0.45, y - taille * 0.09, -L * 0.36, y + taille * 0.13, -L * 0.2, y - taille * 0.05); x.stroke();
    }
  }
  x.restore();
}
function etoile(x, cx, cy, r) {
  x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.42 : r; x.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k); }
  x.closePath(); x.fill();
}

export function murDeFond() {
  return toile(4096, 1024, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f1ece1'); g.addColorStop(1, '#e9e4da');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const bandes = [['rgba(186,196,214,.55)', 0], ['rgba(246,243,236,.95)', 80], ['rgba(170,184,207,.55)', 170], ['rgba(243,240,233,.95)', 262], ['rgba(156,172,199,.5)', 352]];
    for (const [c, d] of bandes) {
      x.fillStyle = c; x.beginPath(); x.moveTo(w * 0.28, h);
      x.bezierCurveTo(w * 0.42, h * 0.92 + d * 0.6, w * 0.5, h * 0.12 + d, w, h * 0.02 + d); x.lineTo(w, h); x.closePath(); x.fill();
    }
    x.fillStyle = 'rgba(255,255,255,.92)';
    for (let i = 0; i < 8; i++) etoile(x, w * (0.56 + i * 0.055), h * (0.4 - 0.13 * Math.sin((i / 7) * 1.7)), 34);
    sigle(x, w * 0.17, h * 0.4, 400);
    x.fillStyle = '#9a7a37'; x.font = '400 92px "Libre Caslon Text", Georgia, serif'; x.textAlign = 'center'; x.fillText('MIAMI  2026', w * 0.17, h * 0.71);
  });
}

export function moquette() {
  const r = alea(3);
  return toile(4096, 4096, (x, w, h) => {
    x.fillStyle = '#ece8e1'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const cx = r() * w, cy = r() * h, R = 150 + r() * 420, g = x.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, r() > 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(150,135,120,.05)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(cx - R, cy - R, R * 2, R * 2);
    }
    // Ombre douce sous la table et les fauteuils.
    const om = x.createRadialGradient(w / 2, h / 2, w * 0.215, w / 2, h / 2, w * 0.35);
    om.addColorStop(0, 'rgba(92,72,58,0)'); om.addColorStop(0.2, 'rgba(92,72,58,.34)'); om.addColorStop(0.62, 'rgba(92,72,58,.3)'); om.addColorStop(1, 'rgba(92,72,58,0)');
    x.fillStyle = om; x.fillRect(0, 0, w, h);
    // Grands sigles tissés autour de la table.
    for (let i = 0; i < 4; i++) {
      x.save(); x.translate(w / 2, h / 2); x.rotate((i * Math.PI) / 2 + Math.PI / 4);
      sigle(x, 0, w * 0.41, 360, { couleur: 'rgba(196,178,170,.62)', ruban: false }); x.restore();
    }
    x.strokeStyle = 'rgba(190,172,160,.35)'; x.lineWidth = 6; x.beginPath(); x.arc(w / 2, h / 2, w * 0.352, 0, 7); x.stroke();
  });
}

export function grain(taille = 512, a = 118, b = 138) {
  const r = alea(11);
  const t = toile(taille, taille, (x, w, h) => {
    const im = x.createImageData(w, h);
    for (let i = 0; i < im.data.length; i += 4) { const v = a + r() * (b - a); im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    x.putImageData(im, 0, 0);
  }, { srgb: false });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Toutes les plaques sur une seule image ; chaque plaque occupe une case. */
export function plaques(noms, col = 4) {
  const lig = Math.ceil(noms.length / col), W = 512, H = 112;
  const t = toile(W * col, H * lig, (x) => {
    noms.forEach((n, i) => {
      const X = (i % col) * W, Y = Math.floor(i / col) * H;
      const g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, '#3a45c4'); g.addColorStop(1, '#2a339f');
      x.fillStyle = g; x.fillRect(X, Y, W, H);
      x.strokeStyle = 'rgba(214,184,110,.85)'; x.lineWidth = 3; x.strokeRect(X + 7, Y + 7, W - 14, H - 14);
      x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
      x.font = '700 30px "Libre Caslon Text", Georgia, serif'; x.fillText('G20', X + 24, Y + H / 2 + 2);
      x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(X + 92, Y + 28, 2, H - 56);
      let s = 46; x.fillStyle = '#fff'; x.textAlign = 'center';
      do { x.font = `700 ${s}px "Libre Caslon Text", Georgia, serif`; s--; } while (x.measureText(n).width > W - 130 && s > 16);
      x.fillText(n, X + 300, Y + H / 2 + 3);
    });
  });
  return { texture: t, col, lig };
}

export function disque() {
  return toile(1024, 1024, (x, w) => {
    x.fillStyle = '#54453d'; x.fillRect(0, 0, w, w);
    const g = x.createRadialGradient(w / 2, w / 2, 40, w / 2, w / 2, w / 2); g.addColorStop(0, '#75645a'); g.addColorStop(1, '#4c3d35');
    x.fillStyle = g; x.beginPath(); x.arc(w / 2, w / 2, w / 2, 0, 7); x.fill();
    x.strokeStyle = '#b79650'; x.lineWidth = 7; x.beginPath(); x.arc(w / 2, w / 2, w * 0.43, 0, 7); x.stroke();
    sigle(x, w / 2, w * 0.49, 300, { ruban: false });
  });
}

const imagesDrapeau = new Map();
/** Charge un drapeau SVG en lui donnant des dimensions explicites (sinon Firefox refuse de le dessiner). */
export function chargerDrapeau(code) {
  if (!imagesDrapeau.has(code)) {
    imagesDrapeau.set(code, fetch(urlDrapeau[code]).then((r) => { if (!r.ok) throw new Error(`drapeau ${code}`); return r.text(); }).then((s) => new Promise((ok, non) => {
      const u = URL.createObjectURL(new Blob([s.replace('<svg ', '<svg width="640" height="480" ')], { type: 'image/svg+xml' }));
      const im = new Image(); im.onload = () => { ok(im); URL.revokeObjectURL(u); }; im.onerror = non; im.src = u;
    })));
  }
  return imagesDrapeau.get(code);
}

/** Écrans de la console : G20 Miami au repos, drapeau du pays regardé sinon. */
export function ecran() {
  const c = document.createElement('canvas'); c.width = 768; c.height = 432;
  const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  let jeton = 0;
  const repos = () => {
    const g = x.createLinearGradient(0, 0, 768, 432); g.addColorStop(0, '#1c2570'); g.addColorStop(1, '#3a48b8');
    x.fillStyle = g; x.fillRect(0, 0, 768, 432);
    x.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 9; i++) etoile(x, 80 + i * 76, 70 + 18 * Math.sin(i), 15);
    sigle(x, 384, 215, 170, { ruban: false, couleur: '#f0dca6' });
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '400 40px "Libre Caslon Text", Georgia, serif'; x.fillText('MIAMI 2026', 384, 340);
    t.needsUpdate = true;
  };
  repos();
  return {
    texture: t,
    async montrer(siege) {
      const j = ++jeton;
      if (!siege) return repos();
      const im = await chargerDrapeau(siege.drapeau).catch(() => null);
      if (j !== jeton || !im) return undefined;
      x.drawImage(im, 0, -72, 768, 576);
      const g = x.createLinearGradient(0, 250, 0, 432); g.addColorStop(0, 'rgba(10,12,34,0)'); g.addColorStop(1, 'rgba(10,12,34,.86)');
      x.fillStyle = g; x.fillRect(0, 250, 768, 182);
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 50px "Libre Caslon Text", Georgia, serif'; x.fillText(siege.pays, 384, 392, 720);
      t.needsUpdate = true;
      return undefined;
    },
  };
}
