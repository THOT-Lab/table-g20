import * as THREE from 'three';
import { R, surCercle } from './salle.js';
import { angle } from '../data/sieges.js';

const TAU = Math.PI * 2;
export const doux = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (6 * t - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
const ecart = (a, b) => { const d = (b - a) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };

const VITESSE = 0.082; // rad/s : un tour complet en 77 secondes environ
const EPAULE = { r: 8.34, l: -0.27, y: 1.5, champ: 1.08 };
const CHAMP = 1.08;
const ORBITE = { r: 1.2, y: 1.64, pente: 0.012 };

/**
 * Caméra pilotée par lacet et tangage. Aucun à-coup : chaque plan part de la
 * position réelle de la caméra, avec une accélération et une vitesse nulles aux bornes.
 */
export class Camera {
  constructor(cam, reduit = false) {
    this.cam = cam; this.reduit = reduit;
    this.pos = new THREE.Vector3(0, 24, 0); this.lacet = 0; this.tangage = -Math.PI / 2; this.fov = 40;
    this.etat = 'survol'; this.vitesse = 0; this.arret = false; this.elan = 0; this.vers = null;
    this.t = 0; this.duree = 1; this.siege = -1; this.fin = null; this.horloge = 0;
    this.souris = { x: 0, y: 0 }; this.lent = { x: 0, y: 0 };
    this.decal = { x: 0, y: 0, cx: 0, cy: 0 };
    cam.rotation.order = 'YXZ';
  }
  taille(w, h) { this.w = w; this.h = h; this.cam.aspect = w / h; }
  /** Champ vertical donnant l'ouverture horizontale voulue, quel que soit l'écran. */
  champ(horizontal) { return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(horizontal / 2) / (this.w / this.h))), 30, 66); }
  hauteurSurvol() { const a = this.w / this.h, f = Math.tan(THREE.MathUtils.degToRad(20)); return Math.max(9.6 / f, 9.4 / (f * a)); }

  #plan(etat, duree) {
    this.depart = { pos: this.pos.clone(), lacet: this.lacet, tangage: this.tangage, fov: this.fov };
    this.etat = etat; this.t = 0; this.duree = this.reduit ? 0.001 : duree;
    return new Promise((ok) => { this.fin?.(false); this.fin = ok; });
  }
  descendre() { return this.#plan('descente', 7.2); }
  prendre(i) {
    this.siege = i;
    const p = this.#plan('vol', 6.4), th = angle(i);
    const dehors = surCercle(th, 1), cote = new THREE.Vector3(dehors.z, 0, -dehors.x);
    const P = (r, l, y) => new THREE.Vector3().addScaledVector(dehors, r).addScaledVector(cote, l).setY(y);
    // De la console, un arc par le côté, puis on se pose derrière l'épaule gauche : tête et épaule restent en bas à droite.
    const pts = [this.pos.clone(), P(3.9, 0.45, 1.86), P(6.35, 0.9, 1.98), P(8.15, 1.04, 2.0), P(9.3, 0.5, 1.86), P(9.05, -0.12, 1.68), P(EPAULE.r, EPAULE.l, EPAULE.y)];
    this.courbe = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); this.courbe.arcLengthDivisions = 400;
    this.ecartDepart = ecart(this.#lacetVol(0), this.lacet);
    if (!this.reduit) this.duree += Math.abs(this.ecartDepart) * 0.7;
    return p;
  }
  revenir() {
    const p = this.#plan('retour', 5.4);
    this.courbe = new THREE.CatmullRomCurve3([...this.courbe.points].reverse(), false, 'centripetal'); this.courbe.arcLengthDivisions = 400;
    this.courbe.points[0].copy(this.pos);
    const y = Math.PI - angle(this.siege);
    this.courbe.points[this.courbe.points.length - 1].copy(this.#surOrbite(y));
    this.ecartDepart = ecart(this.#lacetVol(1), this.lacet); this.courbe.updateArcLengths();
    return p;
  }
  /** Tourne vers un siège sans quitter le centre (liste des pays, clavier). */
  viser(i) { if (this.etat === 'orbite') this.vers = i === null ? null : -angle(i) + Math.PI; }
  glisser(dx) { if (this.etat === 'orbite') { this.vers = null; this.elan = dx; this.lacet += dx; } }
  /** Flou du premier plan : monte à mesure que la caméra se pose. */
  epaule() { return this.etat === 'siege' ? 1 : this.etat === 'vol' ? doux((this.t - 0.8) / 0.18) : this.etat === 'retour' ? 1 - doux((this.t - 0.02) / 0.16) : 0; }
  cadrer(x, y) { this.decal.cx = x; this.decal.cy = y; }

  /** Lacet pendant le vol : face au dirigeant, puis demi-tour vers le centre de la table. */
  #lacetVol(u) { return Math.PI - angle(this.siege) - Math.PI * doux((u - 0.22) / 0.62); }
  #surOrbite(l) { return new THREE.Vector3(-Math.sin(l) * ORBITE.r, ORBITE.y, -Math.cos(l) * ORBITE.r); }

  maj(dt) {
    dt = Math.min(dt, 0.05); this.horloge += dt;
    const D = this.depart;
    if (this.etat === 'survol') {
      this.pos.set(0, this.hauteurSurvol(), 0); this.lacet = 0; this.tangage = -Math.PI / 2; this.fov = 40;
    } else if (this.etat === 'descente') {
      this.t += dt / this.duree; const k = doux(this.t), fin = D.lacet - 2.5;
      this.lacet = mix(D.lacet, fin, k);
      const bas = this.#surOrbite(this.lacet), h = Math.pow(1 - k, 1.35);
      this.pos.set(bas.x * k, mix(ORBITE.y, D.pos.y, h), bas.z * k);
      this.tangage = mix(ORBITE.pente, -Math.PI / 2, 1 - doux((this.t - 0.22) / 0.78));
      this.fov = mix(D.fov, this.champ(CHAMP), k);
      if (this.t >= 1) { this.vitesse = 0; this.#arriver('orbite'); }
    } else if (this.etat === 'orbite') {
      const lisse = 1 - Math.exp(-dt * 3.2);
      if (this.vers !== null) {
        const e = ecart(this.lacet, this.vers), v = THREE.MathUtils.clamp(e * 2.6, -2.2, 2.2);
        this.vitesse += (v - this.vitesse) * (1 - Math.exp(-dt * 7));
      } else {
        this.vitesse += ((this.arret ? 0 : -VITESSE * (this.reduit ? 0 : 1)) - this.vitesse) * lisse;
        this.elan *= Math.exp(-dt * 4); if (!this.glisse) this.lacet += this.elan * dt * 18;
      }
      this.lacet += this.vitesse * dt;
      this.pos.copy(this.#surOrbite(this.lacet));
      this.tangage += (ORBITE.pente + this.lent.y * 0.02 - this.tangage) * lisse;
      this.fov += (this.champ(this.arret || this.vers !== null ? 0.94 : CHAMP) - this.fov) * (1 - Math.exp(-dt * 2.2));
    } else if (this.etat === 'vol' || this.etat === 'retour') {
      this.t += dt / this.duree; const k = doux(this.t), aller = this.etat === 'vol';
      this.pos.copy(this.courbe.getPointAt(Math.min(1, k)));
      // Le regard fait un demi-tour régulier en passant à côté du dirigeant : jamais de coup de fouet.
      const u = aller ? this.t : 1 - this.t, prise = doux(this.t / 0.42);
      const l = this.#lacetVol(u) + this.ecartDepart * (1 - prise);
      const fin = this.w < this.h ? -0.1 : -0.155;
      const passage = -0.34 * Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.18) / 0.66)));
      const g = mix(D.tangage, mix(ORBITE.pente, fin, doux((u - 0.3) / 0.7)) + passage * (1 - 0.35 * u), prise);
      this.lacet = l; this.tangage = g;
      this.fov = mix(D.fov, this.champ(aller ? EPAULE.champ : CHAMP), k);
      if (this.t >= 1) { this.base = { lacet: l, tangage: g }; this.vitesse = 0; this.elan = 0; this.vers = null; this.#arriver(aller ? 'siege' : 'orbite'); }
    } else if (this.etat === 'siege') {
      // Point de vue assis : on peut tourner la tête en déplaçant la souris.
      const a = this.reduit ? 0 : 1;
      this.lacet = this.base.lacet - this.lent.x * 0.2 * a + Math.sin(this.horloge * 0.35) * 0.006 * a;
      this.tangage = this.base.tangage + this.lent.y * 0.07 * a + Math.sin(this.horloge * 0.6) * 0.003 * a;
      this.fov += (this.champ(EPAULE.champ) - this.fov) * (1 - Math.exp(-dt * 3));
    }
    const s = 1 - Math.exp(-dt * 2.6);
    this.lent.x += (this.souris.x - this.lent.x) * s; this.lent.y += (this.souris.y - this.lent.y) * s;
    const m = this.reduit ? 1 : 1 - Math.exp(-dt * 2.4);
    this.decal.x += (this.decal.cx - this.decal.x) * m; this.decal.y += (this.decal.cy - this.decal.y) * m;

    const c = this.cam; c.position.copy(this.pos); c.rotation.set(this.tangage, this.lacet, 0); c.fov = this.fov;
    if (Math.abs(this.decal.x) + Math.abs(this.decal.y) > 0.5) c.setViewOffset(this.w, this.h, -this.decal.x, -this.decal.y, this.w, this.h); else c.clearViewOffset();
    c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  #arriver(etat) { this.etat = etat; if (etat === 'siege') { this.lent.x = 0; this.lent.y = 0; } const f = this.fin; this.fin = null; f?.(true); }
}
