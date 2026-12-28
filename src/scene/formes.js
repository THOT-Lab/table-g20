import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const lin = (c) => new THREE.Color(c);

/** Peint une géométrie d'une couleur unie (attribut par sommet) pour pouvoir tout fusionner. */
export function teinter(geo, couleur) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (geo.index) geo.dispose();
  g.deleteAttribute('uv');
  const c = lin(couleur);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

export const fusionner = (liste) => {
  const g = mergeGeometries(liste.filter(Boolean), false);
  liste.forEach((x) => x && x.dispose());
  return g;
};

/** Grille paramétrique : f(u, v) -> [x, y, z], normales lissées. */
export function nappe(f, nu, nv, { fermeU = false, inverse = false } = {}) {
  const pos = [];
  const idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv));
  const L = nu + 1;
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * L + i, b = a + 1, c = a + L, d = c + 1;
      if (inverse) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (fermeU) {
    const nrm = g.attributes.normal;
    for (let j = 0; j <= nv; j++) {
      const a = j * L, b = a + nu;
      const v = new THREE.Vector3(nrm.getX(a) + nrm.getX(b), nrm.getY(a) + nrm.getY(b), nrm.getZ(a) + nrm.getZ(b)).normalize();
      nrm.setXYZ(a, v.x, v.y, v.z); nrm.setXYZ(b, v.x, v.y, v.z);
    }
  }
  return g;
}

/** Tube de rayon variable le long d'une courbe lisse. */
export function membre(points, rayons, seg = 14, tours = 12, aplat = 1) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const fr = c.computeFrenetFrames(seg, false);
  const r = (t) => {
    const x = t * (rayons.length - 1), i = Math.min(Math.floor(x), rayons.length - 2), k = x - i, s = k * k * (3 - 2 * k);
    return rayons[i] * (1 - s) + rayons[i + 1] * s;
  };
  return nappe((u, v) => {
    const k = Math.round(v * seg), p = c.getPointAt(v), a = u * Math.PI * 2;
    const n = fr.normals[k], b = fr.binormals[k], R = r(v);
    const ca = Math.cos(a) * R, sa = Math.sin(a) * R * aplat;
    return [p.x + n.x * ca + b.x * sa, p.y + n.y * ca + b.y * sa, p.z + n.z * ca + b.z * sa];
  }, tours, seg, { fermeU: true });
}

export const ellipsoide = (x, y, z, rx, ry, rz, a = 14, b = 10) =>
  new THREE.SphereGeometry(1, a, b).scale(rx, ry, rz).translate(x, y, z);

export const lisser = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
