// Vingt élèves simulés sur les vrais relais : node tests/classe.mjs [index de relais, facultatif]
import { Reservation } from '../src/reseau.js';
import { JOUABLES } from '../src/data/sieges.js';
const R = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'], seul = process.argv[2];
const relais = seul === undefined ? R : [R[+seul]];
const salle = `essai-${Math.random().toString(36).slice(2, 10)}`, att = (ms) => new Promise((r) => { setTimeout(r, ms); });
const lancement = Math.random().toString(36).slice(2, 7); // des identifiants propres à cet essai
const id = (i) => `e${lancement}${String(i).padStart(3, '0')}`;
let ko = 0; const verif = (n, c, d = '') => { console.log(`${c ? 'ok ' : 'KO '} ${n} ${d}`); if (!c) ko++; };
const quand = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return Date.now() - t; await att(40); } return -1; };
const faire = (i, o = {}) => new Reservation({ salle, id: id(i), jouables: JOUABLES, relais, ...o });

const c = Array.from({ length: 20 }, (_, i) => faire(i)); let perdus = 0;
c.forEach((x) => x.addEventListener('perdu', () => { perdus++; }));
verif('20 clients connectés', (await quand(() => c.every((x) => x.pret))) >= 0, `(${c.filter((x) => x.pret).length})`);
c.forEach((x, i) => x.prendre(JOUABLES[i]));
let t = await quand(() => c.every((x) => x.moi.c && x.titulaires.size === 20));
verif('20 pays, 20 élèves, tous d’accord', t >= 0 && new Set(c.map((x) => JSON.stringify([...x.titulaires].sort()))).size === 1, `en ${t} ms`);
verif('aucun siège volé', perdus === 0);
const tard = faire(50); await quand(() => tard.pret);
verif('un retardataire voit les 20 sièges pris', tard.titulaires.size === 20 && !tard.prendre('fr'));
c[3].liberer(); t = await quand(() => tard.libre(JOUABLES[3]));
verif('un siège rendu redevient libre', t >= 0, `en ${t} ms`);
// Quatre élèves cliquent au même instant sur le même siège.
const lot = [3, 60, 61, 62].map((i) => (i === 3 ? c[3] : faire(i))); await quand(() => lot.every((x) => x.pret));
lot.forEach((x) => x.prendre(JOUABLES[3])); await att(3500);
const g = lot.filter((x) => x.moi.s === JOUABLES[3]);
verif('conflit simultané : un seul gagnant, le même pour tous', g.length === 1 && [...c, ...lot, tard].every((x) => x.titulaires.get(JOUABLES[3]) === g[0].id), `(${g.map((x) => x.id)})`);
for (const x of [...c, ...lot, tard]) if (x.titulaires.get(JOUABLES[3]) !== g[0]?.id) console.log('   divergent', x.id, x.titulaires.get(JOUABLES[3]), JSON.stringify(x.moi), JSON.stringify([...x.autres].filter(([, e]) => e.s === JOUABLES[3] || lot.some((l) => l.id === x.id)).map(([k, e]) => [k, e.s, e.c, e.n % 1e6])));
// Coupure brutale : le socket est fermé sans prévenir.
const mort = c[7]; verif('siège bien tenu avant la coupure', !tard.libre(JOUABLES[7])); clearInterval(mort.pouls); mort.ferme = true; for (const k of mort.clients) { k.options.reconnectPeriod = 0; k.stream.destroy(); }
t = await quand(() => tard.libre(JOUABLES[7]), 25000); verif('onglet fermé brutalement : siège libéré', t >= 0, `en ${t} ms`);
// Coupure passagère : l’élève revient et garde son siège.
const r = c[9]; for (const k of r.clients) k.stream.destroy(); await att(300); await quand(() => r.pret); await att(2500);
verif('coupure passagère : siège conservé', r.moi.s === JOUABLES[9] && r.moi.c && tard.titulaires.get(JOUABLES[9]) === r.id);
for (const x of [...c, ...lot, tard]) x.fermer(); await att(1200);
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
