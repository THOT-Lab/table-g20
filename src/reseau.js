import mqtt from 'mqtt';
import { attribuer, lire } from './attribution.js';

// Deux relais publics en parallèle : si l'un tombe ou est filtré, l'autre suffit.
// Rien de personnel n'y transite : un identifiant tiré au hasard et un code de pays.
const RELAIS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const BATTEMENT = 25_000, OUBLI = 150_000, CONFIRMATION = 1300;

export class Reservation extends EventTarget {
  /** @param {{salle:string, id:string, jouables:string[], observateur?:boolean, relais?:string[]}} o */
  constructor({ salle, id, jouables, observateur = false, relais = RELAIS }) {
    super();
    Object.assign(this, { salle, id, jouables, observateur });
    this.base = `table-g20/v1/${salle}/`;
    this.autres = new Map(); // id -> { s, c, n, vu, relais:Set }
    this.moi = { s: null, c: false, n: Date.now() };
    this.enLigne = new Set(); this.synchro = new Set(); this.minuterie = null; this.titulaires = new Map();
    this.clients = relais.map((url, i) => this.#brancher(url, i));
    this.pouls = setInterval(() => { this.#publier(); this.#purger(); }, BATTEMENT);
  }
  get connecte() { return this.enLigne.size > 0; }
  get pret() { return this.synchro.size > 0; }

  #brancher(url, i) {
    const c = mqtt.connect(url, {
      clientId: `g20_${this.id}_${i}`, clean: true, keepalive: 30, connectTimeout: 9000, reconnectPeriod: 3000,
      will: { topic: this.base + this.id, payload: '', qos: 1, retain: true },
    });
    c.on('connect', () => {
      const premier = this.enLigne.size === 0;
      this.enLigne.add(i);
      // Après une coupure totale, le siège a pu être repris : on redemande sa confirmation.
      if (premier && this.moi.s && this.moi.c && this.coupure) { this.moi.c = false; this.#programmer(); }
      this.coupure = false;
      c.subscribe(this.base + '+', { qos: 1 }, (err) => {
        if (err) return;
        this.#publier();
        // Certains relais ne gardent pas les messages : on demande aussi aux présents de se signaler.
        c.publish(this.base + 'appel', '1', { qos: 1 });
        setTimeout(() => { if (this.enLigne.has(i)) { this.synchro.add(i); this.#calculer(); this.#signaler(); } }, 1300);
      });
      this.#signaler();
    });
    c.on('close', () => {
      if (!this.enLigne.delete(i)) return;
      this.synchro.delete(i);
      for (const [id, e] of this.autres) { e.relais.delete(i); if (!e.relais.size && this.enLigne.size) this.autres.delete(id); }
      if (!this.enLigne.size) this.coupure = true;
      this.#calculer(); this.#signaler();
    });
    c.on('error', () => {});
    c.on('message', (sujet, charge) => this.#recevoir(sujet.slice(this.base.length), charge.toString(), i));
    return c;
  }
  #recevoir(id, texte, i) {
    if (id === 'appel') { if (this.moi.s && !this.reponse) this.reponse = setTimeout(() => { this.reponse = null; this.#publier(); }, Math.random() * 300); return undefined; }
    // Notre place effacée par le relais (ancienne connexion qui expire) : on la réaffirme.
    if (id === this.id && texte === '' && !this.ferme) { this.#publier(); return undefined; }
    if (id === this.id || !/^[a-z0-9]{6,24}$/.test(id)) return;
    const a = this.autres.get(id);
    if (texte === '') {
      if (a) { a.relais.delete(i); if (!a.relais.size) this.autres.delete(id); }
      return this.#calculer();
    }
    const e = lire(texte, this.jouables);
    if (!e || (!a && this.autres.size > 200)) return undefined;
    const relais = a?.relais ?? new Set(); relais.add(i);
    this.autres.set(id, { ...(a && a.n > e.n ? a : e), vu: Date.now(), relais });
    return this.#calculer();
  }
  #purger() { for (const [id, e] of this.autres) if (Date.now() - e.vu > OUBLI) this.autres.delete(id); this.#calculer(); }
  #publier() {
    if (this.observateur) return;
    this.moi.n++;
    const m = JSON.stringify({ s: this.moi.s, c: this.moi.c, n: this.moi.n });
    for (const c of this.clients) if (c.connected) c.publish(this.base + this.id, m, { qos: 1, retain: true });
  }
  #calculer() {
    const tous = new Map(this.autres); if (this.moi.s) tous.set(this.id, this.moi);
    const avant = JSON.stringify([...this.titulaires].sort());
    this.titulaires = attribuer(tous);
    if (this.moi.s && this.titulaires.get(this.moi.s) !== this.id) {
      const perdu = this.moi.s; this.#lacher(); this.dispatchEvent(new CustomEvent('perdu', { detail: perdu }));
    }
    if (JSON.stringify([...this.titulaires].sort()) !== avant) this.#signaler();
  }
  #signaler() { this.dispatchEvent(new Event('etat')); }
  #programmer() {
    clearTimeout(this.minuterie);
    this.minuterie = setTimeout(() => {
      if (!this.moi.s) return;
      if (!this.pret) { this.#programmer(); return; }
      this.moi.c = true; this.#publier(); this.#calculer(); this.dispatchEvent(new CustomEvent('confirme', { detail: this.moi.s }));
    }, CONFIRMATION);
  }
  #lacher() { clearTimeout(this.minuterie); this.moi.s = null; this.moi.c = false; this.#publier(); const t = new Map(this.autres); this.titulaires = attribuer(t); }

  libre(s) { const t = this.titulaires.get(s); return !t || t === this.id; }
  prendre(s) {
    if (this.observateur || !this.jouables.includes(s) || !this.libre(s)) return false;
    this.moi.s = s; this.moi.c = false; this.#publier(); this.#calculer(); this.#programmer();
    return this.moi.s === s;
  }
  liberer() { if (this.moi.s) { this.#lacher(); this.#signaler(); } }
  fermer() { this.ferme = true; clearInterval(this.pouls); clearTimeout(this.minuterie); for (const c of this.clients) { if (c.connected && !this.observateur) c.publish(this.base + this.id, '', { qos: 0, retain: true }); c.end(); } }
}

/** Identifiant aléatoire : gardé si on recharge la page, renouvelé si on duplique l'onglet. */
export function identifiant() {
  const recharge = performance.getEntriesByType('navigation')[0]?.type === 'reload';
  try {
    const v = sessionStorage.getItem('g20-id'); if (recharge && v) return v;
    const n = Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => x.toString(36).padStart(2, '0')).join('').slice(0, 16);
    sessionStorage.setItem('g20-id', n); sessionStorage.removeItem('g20-siege'); return n;
  } catch { return Math.random().toString(36).slice(2, 14).padEnd(8, '0'); }
}
