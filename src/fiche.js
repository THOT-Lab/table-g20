import { PAYS } from './data/pays.js';
import { SOURCES } from './data/sources.js';

const ech = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const source = (id) => `<br><a href="${SOURCES[id][1]}" target="_blank" rel="noopener">${ech(SOURCES[id][0])}</a>`;
const liste = (l, cl = '') => `<ul class="${cl}">${l.map((x) => (Array.isArray(x) ? `<li>${ech(x[0])}${source(x[1])}</li>` : `<li>${ech(x)}</li>`)).join('')}</ul>`;

export const ONGLETS = [
  ['Présentation', (p) => `<p class="grand">${ech(p.presentation)}</p>${p.note ? `<p class="avert">${ech(p.note)}</p>` : ''}`],
  ['Fondements', (p) => `<h3>Ce qui fonde ses engagements</h3>${liste(p.fondements)}`],
  ['Situation', (p) => `<h3>Où en est-il aujourd’hui ?</h3>${liste(p.situation)}`],
  ['À Miami', (p) => `<h3>Ce qui a été dit au sommet</h3><div class="dit">${p.dit.map((d) => `<div><h4>${ech(d.sujet)}</h4><p class="vf">${ech(d.vf)}</p>${d.vo ? `<p class="vo">« ${ech(d.vo)} »</p>` : ''}<span>${source(d.src).slice(4)}</span></div>`).join('')}</div>`],
  ['Écart', (p) => `<h3>Les faits</h3>${liste(p.faits)}<div class="analyse"><h3>Analyse</h3><p>${ech(p.analyse)}</p></div>`],
  ['À dire', (p) => `<h3>Vos éléments de langage</h3><p class="note">Des propositions pour le débat, pas des citations. Reformulez-les.</p>${liste(p.aDire, 'dire')}<h3>Ce qu’on va vous opposer</h3>${liste(p.attaque)}`],
];

/** Écriture progressive sans saut de mise en page : le texte à venir est déjà là, invisible. */
export function ecrire(racine, { vitesse = 95, immediat = false, fini = () => {} } = {}) {
  if (immediat) { fini(); return () => {}; }
  const noeuds = [], w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) if (w.currentNode.data.trim()) noeuds.push(w.currentNode);
  const blocs = noeuds.map((n) => {
    const texte = n.data, reste = document.createElement('span'); reste.className = 'a-venir'; reste.textContent = texte;
    n.data = ''; n.after(reste); return { n, reste, texte };
  });
  let i = 0, k = 0, dernier = performance.now(), id = 0, arrete = false;
  const clore = () => { arrete = true; cancelAnimationFrame(id); for (const b of blocs) { b.n.data = b.texte; b.reste.remove(); } fini(); };
  const pas = (t) => {
    if (arrete) return;
    k += Math.min(0.1, Math.max(0, (t - dernier) / 1000)) * vitesse; dernier = t;
    while (i < blocs.length && k >= blocs[i].texte.length) { const b = blocs[i++]; k -= b.texte.length; b.n.data = b.texte; b.reste.remove(); }
    if (i >= blocs.length) { arrete = true; fini(); return; }
    const b = blocs[i], c = Math.floor(k); b.n.data = b.texte.slice(0, c); b.reste.textContent = b.texte.slice(c);
    id = requestAnimationFrame(pas);
  };
  id = requestAnimationFrame(pas);
  return () => { if (!arrete) clore(); };
}

export function creerFiche({ quitter, reduit }) {
  const $ = (s) => document.querySelector(s), el = $('#fiche'), corps = $('#f-corps'), nav = $('#onglets'), suite = $('#suite');
  let id = null, actif = 0, finir = () => {}, lus = new Set(), enCours = false;
  const boutons = ONGLETS.map(([nom], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.role = 'tab'; b.textContent = nom; b.id = `onglet-${i}`; b.setAttribute('aria-controls', 'f-corps');
    b.addEventListener('click', () => ouvrir(i));
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const j = (i + d + ONGLETS.length) % ONGLETS.length; ouvrir(j); boutons[j].focus(); } });
    nav.append(b); return b;
  });
  const libelle = () => { suite.textContent = enCours ? 'Tout afficher' : actif < ONGLETS.length - 1 ? `Suite : ${ONGLETS[actif + 1][0]}` : 'Revoir la présentation'; };
  function ouvrir(i) {
    finir(); actif = i;
    boutons.forEach((b, j) => { b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1; });
    corps.setAttribute('aria-labelledby', `onglet-${i}`);
    corps.innerHTML = ONGLETS[i][1](PAYS[id]); corps.scrollTop = 0;
    const vu = lus.has(i); lus.add(i); enCours = !vu && !reduit; libelle();
    finir = ecrire(corps, { vitesse: i === 0 ? 62 : 230, immediat: vu || reduit, fini: () => { enCours = false; libelle(); } });
  }
  suite.addEventListener('click', () => { if (enCours) finir(); else ouvrir((actif + 1) % ONGLETS.length); });
  $('#quitter').addEventListener('click', quitter);
  return {
    largeur: () => (window.innerWidth > 860 ? el.offsetWidth : 0), hauteur: () => (window.innerWidth > 860 ? 0 : el.offsetHeight),
    ouvrir(s, urlDrapeau, prof) {
      id = s.id; lus = new Set();
      $('#f-drapeau').src = urlDrapeau; $('#f-pays').textContent = s.pays; $('#f-role').textContent = `${s.dirigeant}, ${s.fonction.charAt(0).toLowerCase()}${s.fonction.slice(1)}`;
      $('#quitter').textContent = prof ? 'Revenir à la table' : 'Rendre ce siège';
      el.classList.remove('part'); el.hidden = false; ouvrir(0); $('#f-pays').focus({ preventScroll: true });
    },
    statut(t) { $('#f-siege').textContent = t; },
    fermer() { finir(); el.classList.add('part'); setTimeout(() => { if (el.classList.contains('part')) el.hidden = true; }, reduit ? 0 : 460); },
  };
}
