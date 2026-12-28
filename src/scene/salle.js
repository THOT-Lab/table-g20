import * as THREE from 'three';
import { teinter, fusionner, nappe, membre, ellipsoide } from './formes.js';
import { noyer, murDeFond, moquette, grain, plaques, disque, chargerDrapeau, ecran, alea, sigle, toile } from './textures.js';
import { SIEGES, N, angle } from '../data/sieges.js';
import { personnage } from './personnage.js';

export const R = { tableInt: 5.95, tableExt: 7.0, perso: 7.31, plaque: 6.13, console: 1.55 };
export const surCercle = (th, r, y = 0, v = new THREE.Vector3()) => v.set(-Math.sin(th) * r, y, Math.cos(th) * r);
const SALLE = { x: 15.5, z: 19, h: 7.6 };
const bois = (o) => new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0, ...o });

function tourner(profil, seg, tuile) {
  const g = new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tuile, uv.getY(i));
  return g;
}

function table(groupe) {
  const t = noyer(); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = bois({ map: t, roughness: 0.36, envMapIntensity: 0.9 });
  const h = 0.75, a = R.tableInt, b = R.tableExt;
  const plateau = new THREE.Mesh(tourner([[a, h - 0.05], [a, h - 0.008], [a + 0.012, h], [b - 0.012, h], [b, h - 0.008], [b, h - 0.05]], 220, 10).toNonIndexed(), m);
  plateau.geometry.computeVertexNormals();
  // Tablier intérieur, incliné vers le sol comme sur les photos, et piètement côté invités.
  const tablier = new THREE.Mesh(tourner([[a + 0.02, h - 0.05], [a + 0.02, h - 0.12], [a + 0.07, h - 0.12], [a + 0.3, 0.06], [a + 0.3, 0]], 220, 14), m);
  const dos = new THREE.Mesh(tourner([[a + 0.46, 0], [a + 0.46, h - 0.05], [b - 0.02, h - 0.05]], 220, 14), m);
  for (const x of [plateau, tablier, dos]) { x.material.side = THREE.DoubleSide; x.castShadow = x.receiveShadow = true; groupe.add(x); }
  return m;
}

function fauteuil() {
  const cuir = '#e6dfd1', cuirI = '#ded6c6', pied = '#b9a78f';
  const p = [];
  // Coque : tour du dossier, plus haute derrière, qui descend en accoudoirs.
  const A = 2.0;
  p.push(teinter(nappe((u, v) => {
    const a = -Math.PI / 2 + (u * 2 - 1) * A, q = Math.abs(u * 2 - 1);
    const haut = 0.63 + 0.4 * (0.5 + 0.5 * Math.cos(Math.min(1, q * 1.12) * Math.PI));
    const bas = 0.37;
    const s = v * 2 * Math.PI, ep = 0.031 * (1 - 0.35 * Math.pow(q, 12));
    const cy = (bas + haut) / 2, dy = (haut - bas) / 2;
    const e = 0.32, ss = Math.sign(Math.sin(s)) * Math.pow(Math.abs(Math.sin(s)), e), cc = Math.sign(Math.cos(s)) * Math.pow(Math.abs(Math.cos(s)), 1);
    const y = cy + dy * ss, evase = 0.052 * ((y - bas) / 0.6);
    const r = 0.318 + evase + ep * cc;
    return [Math.cos(a) * r * 1.02, y, Math.sin(a) * r * 0.98 + 0.02];
  }, 56, 22, { inverse: true }), cuir));
  for (const s of [-1, 1]) p.push(teinter(ellipsoide(Math.cos(-Math.PI / 2 + s * A) * 0.334, 0.49, Math.sin(-Math.PI / 2 + s * A) * 0.323 + 0.02, 0.03, 0.128, 0.03, 12, 12), cuir));
  // Assise
  p.push(teinter(nappe((u, v) => {
    const a = u * Math.PI * 2, e = 0.55, c = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), e), s = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), e);
    const f = v * Math.PI, r = Math.pow(Math.sin(f), 0.35);
    return [c * 0.262 * r, 0.42 - Math.cos(f) * 0.055, s * 0.262 * r + 0.045];
  }, 40, 14, { fermeU: true, inverse: true }), cuirI));
  p.push(teinter(new THREE.CylinderGeometry(0.17, 0.05, 0.05, 20).translate(0, 0.35, 0.02), pied));
  p.push(teinter(new THREE.CylinderGeometry(0.029, 0.034, 0.24, 14).translate(0, 0.24, 0.02), '#8d8478'));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.35, c = Math.cos(a), s = Math.sin(a);
    p.push(teinter(membre([[c * 0.02, 0.135, s * 0.02 + 0.02], [c * 0.16, 0.12, s * 0.16 + 0.02], [c * 0.32, 0.08, s * 0.32 + 0.02]], [0.03, 0.024, 0.017], 6, 8), pied));
    p.push(teinter(new THREE.SphereGeometry(0.031, 10, 8).scale(0.75, 1, 1).rotateY(-a).translate(c * 0.32, 0.031, s * 0.32 + 0.02), '#2a2726'));
  }
  return fusionner(p);
}

/** Tout ce qui est posé devant chaque convive, fusionné en une seule géométrie. */
function couvert() {
  const h = 0.752, p = [], z = (r) => R.perso - r;
  const boite = (x, y, zz, l, e, L, ry, c) => teinter(new THREE.BoxGeometry(l, e, L).rotateY(ry).translate(x, y, zz), c);
  p.push(boite(0, h + 0.004, 0.62, 0.5, 0.008, 0.34, 0, '#c9bda8'));
  p.push(boite(0.02, h + 0.011, 0.64, 0.21, 0.004, 0.29, 0.06, '#fbfaf6'));
  p.push(boite(0.05, h + 0.0145, 0.645, 0.21, 0.004, 0.29, -0.09, '#ffffff'));
  p.push(teinter(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 8).rotateZ(Math.PI / 2).rotateY(0.9).translate(0.19, h + 0.014, 0.62), '#1a1a1d'));
  p.push(boite(-0.36, h + 0.012, 0.72, 0.19, 0.018, 0.25, 0.1, '#1d1e22'));
  // Tasse et soucoupe
  p.push(teinter(new THREE.LatheGeometry([[0, 0.002], [0.04, 0.003], [0.073, 0.013], [0.074, 0.016], [0.04, 0.007], [0, 0.007]].map((q) => new THREE.Vector2(...q)), 28).translate(0.38, h, 0.52), '#fbfbfa'));
  p.push(teinter(new THREE.LatheGeometry([[0, 0.008], [0.022, 0.009], [0.036, 0.03], [0.041, 0.06], [0.0385, 0.06], [0.033, 0.03], [0, 0.016]].map((q) => new THREE.Vector2(...q)), 24).translate(0.38, h, 0.52), '#fdfdfc'));
  p.push(teinter(new THREE.CylinderGeometry(0.036, 0.036, 0.002, 20).translate(0.38, h + 0.05, 0.52), '#4a2c1c'));
  p.push(teinter(new THREE.TorusGeometry(0.015, 0.0036, 6, 14).translate(0.427, h + 0.034, 0.52), '#fdfdfc'));
  // Micro col de cygne
  p.push(teinter(new THREE.CylinderGeometry(0.045, 0.052, 0.02, 24).translate(-0.17, h + 0.01, 0.93), '#22242a'));
  p.push(teinter(membre([[-0.17, h + 0.02, 0.93], [-0.165, h + 0.2, 0.92], [-0.13, h + 0.3, 0.83], [-0.1, h + 0.32, 0.77]], [0.0045, 0.004, 0.004], 16, 7), '#2a2c33'));
  p.push(teinter(membre([[-0.108, h + 0.317, 0.785], [-0.085, h + 0.322, 0.735]], [0.0095, 0.0085], 2, 9), '#15161a'));
  void z;
  return fusionner(p);
}
function bouteilles() {
  const h = 0.752, prof = [[0, 0], [0.032, 0.002], [0.034, 0.02], [0.034, 0.15], [0.03, 0.18], [0.013, 0.215], [0.0125, 0.25], [0.0145, 0.252], [0.0145, 0.272], [0, 0.273]].map((q) => new THREE.Vector2(...q));
  return fusionner([[0.5, 0.86], [0.585, 0.8]].map(([x, z]) => teinter(new THREE.LatheGeometry(prof, 22).translate(x, h, z), '#ffffff')));
}

function chevalets(groupe) {
  const { texture, col, lig } = plaques(SIEGES.map((s) => s.plaque));
  const mat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.4 });
  const L = 0.6, H = 0.135, P = 0.05, geos = [];
  SIEGES.forEach((s, i) => {
    const u0 = (i % col) / col, v1 = 1 - Math.floor(i / col) / lig, u1 = u0 + 1 / col, v0 = v1 - 1 / lig;
    const g = new THREE.BufferGeometry(), x = L / 2;
    // Prisme à deux faces lisibles, vers le convive et vers le centre.
    const pos = [], uv = [], q = (a, b, c, d, f) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); const U = f ? [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]] : Array(6).fill([u0 + 0.004, v0 + 0.006]); uv.push(...U.flat()); };
    q([x, 0, -P], [-x, 0, -P], [-x, H, -0.006], [x, H, -0.006], true);
    q([-x, 0, P], [x, 0, P], [x, H, 0.006], [-x, H, 0.006], true);
    q([x, H, -0.006], [-x, H, -0.006], [-x, H, 0.006], [x, H, 0.006], false);
    q([x, 0, P], [x, 0, -P], [x, H, -0.006], [x, H, 0.006], false);
    q([-x, 0, -P], [-x, 0, P], [-x, H, 0.006], [-x, H, -0.006], false);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const p = surCercle(angle(i), R.plaque, 0.751);
    geos.push(g.rotateY(Math.PI - angle(i)).translate(p.x, p.y, p.z));
  });
  const m = new THREE.Mesh(fusionner(geos), mat); m.castShadow = m.receiveShadow = true; groupe.add(m);
}

function consoleCentrale(groupe, mBois) {
  const m = mBois.clone(); m.side = THREE.FrontSide;
  const N6 = 6, tour = Math.PI / N6;
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.05, 0.1, 6, 1).rotateY(tour).translate(0, 0.05, 0), m);
  const corps = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.86, 0.78, 6, 1).rotateY(tour).translate(0, 0.49, 0), m);
  const cou = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.25, 0.1, 64).translate(0, 0.93, 0), new THREE.MeshStandardMaterial({ color: '#241a16', roughness: 0.6 }));
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(R.console, R.console - 0.02, 0.09, 128).translate(0, 1.02, 0), [m, new THREE.MeshStandardMaterial({ map: disque(), roughness: 0.38, metalness: 0.12 }), m]);
  const e = ecran(), lum = new THREE.MeshBasicMaterial({ map: e.texture, toneMapped: false, color: '#e8e8ee' });
  const cadre = new THREE.MeshStandardMaterial({ color: '#101014', roughness: 0.3 });
  for (let i = 0; i < N6; i++) {
    const a = (i / N6) * Math.PI * 2, g = new THREE.Group(), pente = Math.atan2(1.86 - 1.32, 0.78) * 0.866;
    const apo = ((1.32 + 1.86) / 2) * Math.cos(tour);
    const noir = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.71, 0.03), cadre), im = new THREE.Mesh(new THREE.PlaneGeometry(1.13, 0.64), lum);
    im.position.z = 0.0165; const pan = new THREE.Group(); pan.add(noir, im); pan.rotation.x = -pente; pan.position.set(0, 0.49, apo + 0.018);
    g.add(pan); g.rotation.y = a; groupe.add(g);
  }
  for (const x of [socle, corps, cou, plateau]) { x.castShadow = x.receiveShadow = true; groupe.add(x); }
  return e;
}

function murs(groupe) {
  const creme = new THREE.MeshStandardMaterial({ color: '#ebe4d6', roughness: 0.92, emissive: '#ebe4d6', emissiveIntensity: 0.16 });
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#cfc3b0', roughness: 1, bumpMap: grain(), bumpScale: 0.4 }));
  sol.material.bumpMap.repeat.set(60, 60); sol.position.y = -0.012; sol.receiveShadow = true; groupe.add(sol);
  const tapis = new THREE.Mesh(new THREE.PlaneGeometry(25, 25).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: moquette(), roughness: 1 }));
  tapis.receiveShadow = true; groupe.add(tapis);

  // Rideaux plissés sur tout le tour.
  const plis = (L, phase) => nappe((u, v) => {
    const x = (u - 0.5) * L, y = v * SALLE.h, a = 0.075 * (1 - 0.25 * v);
    return [x, y, a * Math.sin(x * 15 + phase + 0.5 * Math.sin(x * 2.3)) + 0.03 * Math.sin(x * 37)];
  }, Math.round(L * 24), 3);
  const mRideau = new THREE.MeshStandardMaterial({ color: '#d6cab6', roughness: 0.95, emissive: '#d6cab6', emissiveIntensity: 0.12 });
  const pan = (L, x, z, ry, ph) => { const m = new THREE.Mesh(plis(L + 0.4, ph), mRideau); m.position.set(x, 0, z); m.rotation.y = ry; m.receiveShadow = true; groupe.add(m); };
  pan(SALLE.x * 2, 0, -SALLE.z, 0, 0); pan(SALLE.x * 2, 0, SALLE.z, Math.PI, 1); pan(SALLE.z * 2, -SALLE.x, 0, Math.PI / 2, 2); pan(SALLE.z * 2, SALLE.x, 0, -Math.PI / 2, 3);

  // Grands fonds courbes : ouest, nord, sud.
  const tFond = murDeFond();
  const mFond = new THREE.MeshStandardMaterial({ map: tFond, roughness: 0.85, emissive: '#ffffff', emissiveMap: tFond, emissiveIntensity: 0.24 });
  const fond = (L, H, y0, d, ry) => {
    const g = nappe((u, v) => [(u - 0.5) * L, y0 + v * H, -0.9 * Math.pow(Math.abs(u - 0.5) * 2, 2) * -1], 48, 1);
    const uv = []; for (let j = 0; j <= 1; j++) for (let i = 0; i <= 48; i++) uv.push(i / 48, j); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, mFond), G = new THREE.Group(); m.position.z = -d; m.receiveShadow = true; G.add(m);
    const liste = new THREE.Mesh(nappe((u, v) => [(u - 0.5) * (L + 0.1), y0 + H + v * 0.07, 0.9 * Math.pow(Math.abs(u - 0.5) * 2, 2) + 0.03], 48, 1), new THREE.MeshStandardMaterial({ color: '#b8975a', roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide }));
    liste.position.z = -d; G.add(liste); G.rotation.y = ry; groupe.add(G);
  };
  fond(17, 4.3, 0.9, SALLE.z - 1.3, 0); fond(17, 4.3, 0.9, SALLE.z - 1.3, Math.PI); fond(15, 4.3, 0.25, SALLE.x - 1.1, Math.PI / 2);

  // Pilastres d'angle avec petit sigle doré.
  const tSig = toile(256, 256, (x) => { x.fillStyle = '#efe9dd'; x.fillRect(0, 0, 256, 256); sigle(x, 128, 128, 96); });
  const mSig = new THREE.MeshStandardMaterial({ map: tSig, roughness: 0.8, emissive: '#ffffff', emissiveMap: tSig, emissiveIntensity: 0.16 });
  for (const [x, z] of [[-11.2, -SALLE.z + 0.9], [11.2, -SALLE.z + 0.9], [-11.2, SALLE.z - 0.9], [11.2, SALLE.z - 0.9], [-SALLE.x + 0.9, -9.4], [-SALLE.x + 0.9, 9.4], [SALLE.x - 0.9, -9.4], [SALLE.x - 0.9, 9.4], [SALLE.x - 0.9, 0]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.35, SALLE.h, 1.35), creme); m.position.set(x, SALLE.h / 2, z); m.receiveShadow = true; groupe.add(m);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), mSig), nx = Math.abs(x) > 13 ? -Math.sign(x) : 0, nz = nx ? 0 : -Math.sign(z);
    g.position.set(x + nx * 0.682, 3.7, z + nz * 0.682); g.rotation.y = nx ? (nx * Math.PI) / 2 : nz > 0 ? 0 : Math.PI; groupe.add(g);
  }

  // Plafond lumineux et bandeau taupe. Une seule face : invisible quand la caméra est au-dessus.
  const dalle = new THREE.Mesh(new THREE.PlaneGeometry(19, 25).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
  dalle.position.y = 6.5; groupe.add(dalle);
  const forme = new THREE.Shape([[-30, -30], [30, -30], [30, 30], [-30, 30]].map((p) => new THREE.Vector2(...p)));
  forme.holes.push(new THREE.Path([[-9.7, -12.7], [-9.7, 12.7], [9.7, 12.7], [9.7, -12.7]].map((p) => new THREE.Vector2(...p))));
  const pl = new THREE.Mesh(new THREE.ShapeGeometry(forme).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d9d0c1', roughness: 1, emissive: '#6e6557', emissiveIntensity: 0.55 }));
  pl.position.y = SALLE.h - 0.02; groupe.add(pl);
  const joue = new THREE.MeshStandardMaterial({ color: '#a5998a', roughness: 0.9, emissive: '#6d655a', emissiveIntensity: 0.4 });
  for (const [l, L, x, z, ry] of [[19.4, 1.12, 0, -12.7, 0], [19.4, 1.12, 0, 12.7, Math.PI], [25.4, 1.12, -9.7, 0, Math.PI / 2], [25.4, 1.12, 9.7, 0, -Math.PI / 2]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, L), joue); m.position.set(x, 7.03, z); m.rotation.y = ry + Math.PI; groupe.add(m);
  }
  const fil = new THREE.MeshBasicMaterial({ color: '#cfd0d2' });
  for (const [l, L] of [[0.03, 25], [19, 0.03]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, L).rotateX(Math.PI / 2), fil); m.position.y = 6.495; groupe.add(m); }
}

function tribunes(groupe) {
  const creme = '#e3d9c6', p = [];
  const h = 1.12;
  for (const s of [-1, 1]) {
    p.push(teinter(new THREE.BoxGeometry(17, h, 2.6).translate(0, h / 2, s * 15.9), '#efe7d8'));
    p.push(teinter(new THREE.BoxGeometry(17.1, 0.9, 0.12).translate(0, h + 0.1, s * 14.55), '#ece4d4'));
    p.push(teinter(new THREE.BoxGeometry(17.12, 0.045, 0.16).translate(0, h + 0.57, s * 14.55), '#b8975a'));
  }
  // Pupitres des délégations, à l'est et à l'ouest.
  for (const s of [-1, 1]) for (const z of [-5.4, 0, 5.4]) {
    p.push(teinter(new THREE.BoxGeometry(0.7, 0.82, 4.4).translate(s * 11.9, 0.41, z), '#e9e1d1'));
    p.push(teinter(new THREE.BoxGeometry(0.78, 0.04, 4.5).translate(s * 11.9, 0.84, z), '#d8ccb6'));
  }
  const m = new THREE.Mesh(fusionner(p), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })); m.castShadow = m.receiveShadow = true; groupe.add(m);

  // Photographes : silhouettes sombres, appareil levé. Conseillers assis derrière les pupitres.
  const debout = (leve) => {
    const q = [], noir = '#3c3e48';
    q.push(teinter(membre([[0, 0.82, 0], [0, 1.1, 0.01], [0, 1.4, 0.01], [0, 1.52, 0]], [0.16, 0.17, 0.2, 0.07], 10, 12, 0.68), noir));
    for (const s of [-1, 1]) {
      q.push(teinter(membre([[s * 0.09, 0.86, 0], [s * 0.1, 0.45, 0.02], [s * 0.1, 0.03, 0]], [0.09, 0.066, 0.05], 8, 9), '#2f3139'));
      q.push(teinter(membre([[s * 0.19, 1.43, 0], [s * 0.27, 1.2, 0.09], [s * 0.09, leve ? 1.57 : 1.18, 0.25]], [0.056, 0.048, 0.034], 10, 9), noir));
    }
    q.push(teinter(ellipsoide(0, 1.66, 0.01, 0.082, 0.112, 0.096, 14, 12), '#b98f73')); q.push(teinter(ellipsoide(0, 1.7, -0.012, 0.09, 0.092, 0.1, 14, 10), '#2b2320'));
    const y = leve ? 1.62 : 1.2;
    q.push(teinter(new THREE.BoxGeometry(0.15, 0.1, 0.08).translate(0, y, 0.24), '#0e0e10')); q.push(teinter(new THREE.CylinderGeometry(0.038, 0.034, 0.17, 14).rotateX(Math.PI / 2).translate(0, y, 0.35), '#0b0b0d'));
    return fusionner(q);
  };
  const r = alea(21), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), o = new THREE.Object3D(), c = new THREE.Color();
  for (const leve of [true, false]) {
    const im = new THREE.InstancedMesh(debout(leve), mat, 44); im.castShadow = true;
    for (let i = 0; i < 44; i++) {
      const s = i < 22 ? -1 : 1, k = i % 22;
      o.position.set(-7.9 + k * 0.74 + (leve ? 0 : 0.35) + (r() - 0.5) * 0.22, h - 0.02, s * (leve ? 15.05 + r() * 0.35 : 15.75 + r() * 0.5));
      o.rotation.y = (s < 0 ? 0 : Math.PI) + (r() - 0.5) * 0.55; o.scale.setScalar(0.94 + r() * 0.13); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, c.setHSL(0.6 + r() * 0.1, 0.08, 0.72 + r() * 0.5));
    }
    groupe.add(im);
  }
  const assis = new THREE.InstancedMesh(fusionner([
    teinter(membre([[0, 0.5, 0], [0, 0.85, 0.02], [0, 1.06, 0.01], [0, 1.15, 0]], [0.17, 0.18, 0.2, 0.07], 8, 12, 0.7), '#3b4051'),
    teinter(ellipsoide(0, 1.29, 0.01, 0.08, 0.11, 0.094, 14, 12), '#c69a7c'), teinter(ellipsoide(0, 1.33, -0.012, 0.087, 0.09, 0.098, 14, 10), '#30261f'),
    teinter(new THREE.BoxGeometry(0.5, 0.5, 0.07).translate(0, 0.72, -0.24), '#ddd3c1'),
  ]), mat, 30);
  for (let i = 0; i < 30; i++) {
    const s = i < 15 ? -1 : 1, k = i % 15, z = -5.4 + Math.floor(k / 5) * 5.4 + ((k % 5) - 2) * 0.82;
    o.position.set(s * 12.75, 0, z); o.rotation.set(0, s < 0 ? Math.PI / 2 : -Math.PI / 2, 0); o.scale.setScalar(1); o.updateMatrix(); assis.setMatrixAt(i, o.matrix); assis.setColorAt(i, c.setHSL(0.6, 0.05, 0.8 + r() * 0.4));
  }
  assis.castShadow = true; groupe.add(assis);
}

function drapeaux(groupe, invalider) {
  const or = '#c7a45a', mats = [];
  SIEGES.forEach((s, i) => {
    // Deux rangées en arc, aux angles nord-ouest et sud-ouest.
    const nord = i % 2 === 0, k = Math.floor(i / 2), t = k / 18;
    const x = THREE.MathUtils.lerp(-13.6, -9.2, t), z = (nord ? -1 : 1) * (THREE.MathUtils.lerp(9.6, 15.2, t) + Math.sin(t * Math.PI) * 0.8);
    const g = new THREE.Group(); g.position.set(x, 0, z); g.lookAt(0, 0, 0);
    const mat = new THREE.MeshStandardMaterial({ color: '#d8d2c6', roughness: 0.8, side: THREE.DoubleSide });
    const ph = i * 1.7;
    const geo = nappe((u, v) => {
      // Drapé tombant le long de la hampe.
      const chute = Math.pow(u, 0.75), larg = 0.36 * u;
      return [larg * (0.8 + 0.12 * Math.sin(ph)), 2.66 - v * 1.02 - chute * 0.62 * (1 - 0.12 * v), 0.085 * Math.sin(u * 13 + ph + v) * (0.25 + u)];
    }, 26, 14);
    const uv = []; for (let b = 0; b <= 14; b++) for (let a = 0; a <= 26; a++) uv.push(a / 26, 1 - b / 14);
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const toileD = new THREE.Mesh(geo, mat); toileD.castShadow = true; g.add(toileD); groupe.add(g); mats.push([s, mat]);
  });
  const hampe = fusionner([
    teinter(new THREE.CylinderGeometry(0.016, 0.016, 2.75, 10).translate(0, 1.38, 0), or), teinter(new THREE.SphereGeometry(0.042, 14, 10).scale(1, 1.5, 1).translate(0, 2.79, 0), or), teinter(new THREE.CylinderGeometry(0.14, 0.18, 0.08, 20).translate(0, 0.04, 0), or),
  ]);
  const im = new THREE.InstancedMesh(hampe, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.55 }), N), o = new THREE.Object3D();
  SIEGES.forEach((_, i) => { const nord = i % 2 === 0, t = Math.floor(i / 2) / 18; o.position.set(THREE.MathUtils.lerp(-13.6, -9.2, t), 0, (nord ? -1 : 1) * (THREE.MathUtils.lerp(9.6, 15.2, t) + Math.sin(t * Math.PI) * 0.8)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  groupe.add(im);
  return Promise.all(mats.map(([s, m]) => chargerDrapeau(s.drapeau).then((img) => { m.map = toile(384, 288, (x) => x.drawImage(img, 0, 0, 384, 288), { aniso: 4 }); m.color.set('#ffffff'); m.needsUpdate = true; invalider(); }).catch(() => {})));
}

export function construireSalle(scene) {
  const g = new THREE.Group(); scene.add(g);
  murs(g); tribunes(g);
  const mBois = table(g); chevalets(g);
  const e = consoleCentrale(g, mBois);
  const pret = drapeaux(g, () => {});

  const o = new THREE.Object3D();
  const semer = (geo, mat, r, ombre = true) => {
    const m = new THREE.InstancedMesh(geo, mat, N);
    for (let i = 0; i < N; i++) { surCercle(angle(i), r, 0, o.position); o.rotation.y = Math.PI - angle(i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.castShadow = ombre; m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m;
  };
  semer(fauteuil(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), R.perso + 0.02);
  semer(couvert(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), R.perso);
  semer(bouteilles(), new THREE.MeshPhysicalMaterial({ color: '#1b2fb0', roughness: 0.12, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 }), R.perso);

  // Dirigeants
  const cible = new THREE.CapsuleGeometry(0.36, 0.55, 4, 10).translate(0, 0.98, 0.06), invisible = new THREE.MeshBasicMaterial({ visible: false });
  const persos = SIEGES.map((s, i) => {
    const { corps, tete } = personnage(s.look, i);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, emissive: '#ffe9c4', emissiveIntensity: 0 });
    const P = new THREE.Group(); surCercle(angle(i), R.perso, 0, P.position); P.rotation.y = Math.PI - angle(i);
    const c = new THREE.Mesh(corps, mat), pivot = new THREE.Group(), t = new THREE.Mesh(tete.translate(0, -1.2, 0).scale(1.15, 1.15, 1.15), mat), z = new THREE.Mesh(cible, invisible);
    pivot.position.y = 1.172; pivot.add(t); for (const m of [c, t]) { m.castShadow = m.receiveShadow = true; }
    z.userData.i = i; P.add(c, pivot, z); g.add(P);
    return { ...s, i, groupe: P, tete: pivot, mat, zone: z, regard: 0, lueur: 0 };
  });
  return { groupe: g, persos, ecran: e, pret };
}
