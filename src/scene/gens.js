import * as THREE from 'three';

// Chaque dirigeant est une vraie photo détourée, gonflée en volume léger :
// la face porte la photo, le dos une version reconstituée (cheveux, nuque, veste).
// Toutes les images sont à la même échelle : 640 × 800 px, 900 px par mètre, yeux au point (320, 232).
const W = 640, H = 800, EX = 320, EY = 232, PX = 900, OEIL = 1.245;
const NX = 64, NY = 80;
const racine = `${import.meta.env.BASE_URL}photos/gens/`;

const image = (url) => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => non(new Error(url)); i.src = url; });
const texture = (img, aniso = 8) => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };

function relief(img) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data, w = c.width, h = c.height;
  return (u, v) => {
    const a = Math.min(w - 1.001, Math.max(0, u * w - 0.5)), b = Math.min(h - 1.001, Math.max(0, v * h - 0.5)), i = a | 0, j = b | 0, p = a - i, q = b - j;
    const g = (I, J) => d[(J * w + I) * 4];
    return ((g(i, j) * (1 - p) + g(i + 1, j) * p) * (1 - q) + (g(i, j + 1) * (1 - p) + g(i + 1, j + 1) * p) * q) / 255 * 0.2;
  };
}

/** Une maille n'est dessinée que si la silhouette passe à proximité. */
function proche(plein, i, j) {
  for (let b = Math.max(0, j - 2); b <= Math.min(NY, j + 3); b++) for (let a = Math.max(0, i - 2); a <= Math.min(NX, i + 3); a++) if (plein[b * (NX + 1) + a]) return true;
  return false;
}

function coque(z, dos) {
  const pos = [], uv = [], idx = [], plein = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const u = i / NX, v = j / NY, e = z(u, v);
    pos.push((u * W - EX) / PX, OEIL + (EY - v * H) / PX, dos ? -e * 0.95 : e); uv.push(u, 1 - v); plein.push(e > 0.0005);
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
    if (!proche(plein, i, j)) continue;
    if (dos) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

export function asseoir(id, groupe) {
  const buste = new THREE.Group(); groupe.add(buste);
  const o = { alphaTest: 0.5, alphaToCoverage: true, toneMapped: false };
  const mat = new THREE.MeshBasicMaterial({ ...o }), matDos = new THREE.MeshBasicMaterial({ ...o });
  const flouM = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false });
  const p = { buste, mat, matDos, pret: null, premierPlan: null };
  p.pret = Promise.all([image(`${racine}${id}.webp`), image(`${racine}${id}-dos.webp`), image(`${racine}${id}-z.png`), image(`${racine}${id}-flou.webp`)]).then(([f, d, r, n]) => {
    const z = relief(r); mat.map = texture(f); matDos.map = texture(d, 4);
    const face = new THREE.Mesh(coque(z, false), mat), dos = new THREE.Mesh(coque(z, true), matDos);
    for (const m of [face, dos]) { m.castShadow = true; buste.add(m); }
    let voile = null;
    p.premierPlan = (k) => {
      if (k > 0 && !voile) { flouM.map = texture(n, 1); voile = new THREE.Mesh(dos.geometry, flouM); voile.renderOrder = 10; buste.add(voile); }
      if (voile) { voile.visible = k > 0; flouM.opacity = k; }
      dos.visible = k < 0.99; face.visible = k < 0.99;
    };
  });
  return p;
}
