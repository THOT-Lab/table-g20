import '@fontsource/libre-caslon-display/latin-400.css';
import '@fontsource/libre-caslon-text/latin-400.css';
import '@fontsource/libre-caslon-text/latin-700.css';
import '@fontsource/libre-caslon-text/latin-ext-700.css';
import '@fontsource-variable/public-sans';
import './style.css';
import { SIEGES, JOUABLES, parId } from './data/sieges.js';
import { urlDrapeau } from './scene/textures.js';
import { creerMonde } from './scene/monde.js';
import { creerFiche } from './fiche.js';
import { CREDITS } from './data/credits.js';
import { Reservation, identifiant } from './reseau.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const salle = (params.get('salle') || 'principale').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32) || 'principale';
const prof = params.has('prof');
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const etat = (e) => { document.body.dataset.etat = e; };

if (window.parent !== window) document.body.classList.add('cadre');

async function lancer() {
  await Promise.all(['400 40px "Libre Caslon Text"', '700 40px "Libre Caslon Text"', '400 40px "Libre Caslon Display"'].map((f) => document.fonts.load(f, 'G20 É'))).catch(() => {});
  const canvas = $('#scene'), monde = creerMonde(canvas, { reduit }), { rig } = monde;
  const reseau = new Reservation({ salle, id: identifiant(), jouables: JOUABLES, observateur: prof });
  const fiche = creerFiche({ quitter: revenir, reduit });
  const bulle = $('#bulle'), rangee = $('#pays'), avis = $('#avis');
  let souris = null, tactile = false, survole = -1, parListe = -1, cible = null, tire = null, tAvis = 0;

  function prevenir(t) { avis.textContent = t; avis.hidden = false; clearTimeout(tAvis); tAvis = setTimeout(() => { avis.hidden = true; }, 5200); }

  // --- Rangée des pays ---
  const puces = Object.fromEntries(JOUABLES.map((id) => {
    const b = document.createElement('button'), s = parId[id]; b.type = 'button';
    b.innerHTML = `<img src="${urlDrapeau[s.drapeau]}" alt="" width="52" height="39">`;
    const montrer = () => { parListe = s.i; rig.viser(s.i); }, cacher = () => { if (parListe === s.i) { parListe = -1; rig.viser(null); } };
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') montrer(); }); b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') cacher(); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) montrer(); }); b.addEventListener('blur', cacher);
    b.addEventListener('click', () => { if (tactile && parListe !== s.i) montrer(); else choisir(s.i); });
    rangee.append(b); return [id, b];
  }));

  // --- Choisir, revenir ---
  async function choisir(i) {
    const s = SIEGES[i];
    if (rig.etat !== 'orbite') return;
    if (!s.jouable) { prevenir(`${s.pays} est invité au sommet : ce siège ne se joue pas.`); return; }
    if (!prof && !reseau.prendre(s.id)) { prevenir(`${s.pays} : ce siège est déjà pris. Choisissez-en un autre.`); return; }
    try { sessionStorage.setItem('g20-siege', s.id); } catch { /* navigation privée */ }
    cible = i; monde.assis = i; parListe = -1; monde.survole = survole = -1; monde.ecran.montrer(s);
    rangee.hidden = true; etat('vol'); rafraichir();
    const vol = rig.prendre(i);
    setTimeout(() => { if (cible === i) { fiche.ouvrir(s, urlDrapeau[s.drapeau], prof); cadrer(); rafraichir(); } }, reduit ? 0 : 3300);
    if (await vol && cible === i) etat('siege');
  }
  async function revenir() {
    if (cible === null || rig.etat !== 'siege') return;
    cible = null; reseau.liberer(); try { sessionStorage.removeItem('g20-siege'); } catch { /* rien */ }
    fiche.fermer(); rig.cadrer(0, 0); etat('retour'); monde.ecran.montrer(null);
    const fin = rig.revenir(); rafraichir(); await fin; monde.assis = -1; ouvrirTable();
  }
  function ouvrirTable() { etat('orbite'); rangee.hidden = false; $('#etat').hidden = false; rafraichir(); }
  const cadrer = () => { if (cible !== null) rig.cadrer(fiche.largeur() / 2, -fiche.hauteur() / 2); };
  window.addEventListener('resize', cadrer);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#apropos').open) revenir(); });

  // --- Réseau ---
  function rafraichir() {
    const n = JOUABLES.filter((id) => reseau.titulaires.has(id)).length;
    $('#pris').textContent = `${n} siège${n > 1 ? 's' : ''} pris sur 20`;
    const l = $('#ligne'); l.className = reseau.connecte ? 'oui' : performance.now() > 12000 ? 'non' : '';
    l.textContent = reseau.connecte ? `En direct${salle === 'principale' ? '' : `, salle ${salle}`}` : performance.now() > 12000 ? 'Hors ligne' : 'Connexion…';
    for (const id of JOUABLES) {
      const pris = !reseau.libre(id), b = puces[id]; b.classList.toggle('pris', pris);
      b.setAttribute('aria-label', `${parId[id].pays}, ${pris ? 'déjà pris' : 'libre'}`); b.setAttribute('aria-disabled', pris && !prof);
    }
    if (cible !== null) {
      const id = SIEGES[cible].id;
      fiche.statut(prof ? (reseau.titulaires.has(id) ? 'Mode enseignant : ce siège est pris par un élève.' : 'Mode enseignant : ce siège est libre.')
        : !reseau.connecte ? 'Hors ligne : les autres ne voient pas encore votre choix.' : reseau.moi.c ? 'Ce siège est à vous. Les autres le voient pris.' : 'Réservation en cours…');
    }
    majBulle(true);
  }
  reseau.addEventListener('etat', rafraichir); reseau.addEventListener('confirme', rafraichir);
  reseau.addEventListener('perdu', async (e) => {
    prevenir(`${parId[e.detail].pays} vient d’être pris par quelqu’un d’autre, au même instant. Choisissez un autre siège.`);
    if (rig.etat === 'vol') await new Promise((ok) => { const t = setInterval(() => { if (rig.etat !== 'vol') { clearInterval(t); ok(); } }, 60); });
    revenir();
  });
  setInterval(rafraichir, 4000);

  // --- Pointeur ---
  canvas.addEventListener('pointermove', (e) => {
    tactile = e.pointerType !== 'mouse'; souris = { x: e.clientX, y: e.clientY };
    if (!tactile || tire) { rig.souris.x = (e.clientX / innerWidth) * 2 - 1; rig.souris.y = 1 - (e.clientY / innerHeight) * 2; }
    if (tire) { const dx = e.clientX - tire.x; tire.x = e.clientX; tire.total += Math.abs(dx); if (tire.total > 6) rig.glisser(dx * 0.0022); }
  });
  canvas.addEventListener('pointerdown', (e) => { tactile = e.pointerType !== 'mouse'; tire = { x: e.clientX, total: 0 }; rig.glisse = true; canvas.setPointerCapture(e.pointerId); });
  const lacher = (e) => {
    const t = tire; tire = null; rig.glisse = false; if (!t || t.total > 6 || e.type === 'pointercancel') return;
    const i = monde.viser(e.clientX, e.clientY);
    if (rig.etat !== 'orbite') return;
    if (tactile) { if (i >= 0 && i === survole) choisir(i); else { survole = i; souris = null; } } else if (i >= 0) choisir(i);
  };
  canvas.addEventListener('pointerup', lacher); canvas.addEventListener('pointercancel', lacher);
  canvas.addEventListener('pointerleave', () => { souris = null; if (!tactile) survole = -1; });

  let montre = -1;
  function majBulle(force) {
    const i = monde.survole; if (i < 0) { bulle.hidden = true; montre = -1; return; }
    if (i !== montre || force) {
      const s = SIEGES[i], pris = s.jouable && !reseau.libre(s.id), neuf = i !== montre; montre = i;
      bulle.querySelector('img').src = urlDrapeau[s.drapeau]; bulle.querySelector('strong').textContent = s.pays; bulle.querySelector('.qui').textContent = s.dirigeant;
      const a = bulle.querySelector('.action');
      a.textContent = rig.etat !== 'orbite' ? '' : !s.jouable ? 'Pays invité, siège non jouable' : prof ? 'Ouvrir la fiche' : pris ? 'Siège déjà pris' : tactile ? 'Touchez encore pour prendre ce siège' : 'Cliquez pour prendre ce siège';
      if (neuf) { bulle.hidden = true; void bulle.offsetWidth; } bulle.hidden = false;
    }
    const p = monde.ecranDe(i, 1.6), w = bulle.offsetWidth, h = bulle.offsetHeight, g = cible !== null ? fiche.largeur() + 10 : 10;
    bulle.style.maxWidth = `${innerWidth - g - 10}px`; bulle.style.visibility = p.devant ? '' : 'hidden';
    bulle.style.transform = `translate3d(${Math.max(g, Math.min(innerWidth - w - 10, p.x - w / 2)).toFixed(1)}px, ${Math.max(62, p.y - h - 14).toFixed(1)}px, 0)`;
  }

  monde.demarrer(() => {
    const libre = rig.etat === 'orbite' || rig.etat === 'siege';
    if (libre && souris && !tactile && !(tire?.total > 6)) survole = monde.viser(souris.x, souris.y);
    if (!libre) survole = -1;
    const i = libre ? (parListe >= 0 ? parListe : survole) : -1, n = i === monde.assis ? -1 : i;
    if (n !== monde.survole) {
      monde.survole = n; if (rig.etat === 'orbite') monde.ecran.montrer(n >= 0 ? SIEGES[n] : null);
      for (const id of JOUABLES) puces[id].classList.toggle('vise', parId[id].i === n);
    }
    rig.arret = n >= 0 || Boolean(tire);
    canvas.className = n >= 0 && rig.etat === 'orbite' ? 'sur' : tire?.total > 6 ? 'tire' : rig.etat === 'orbite' ? 'tourne' : '';
    majBulle(false);
  });

  // --- Ouverture de séance ---
  $('#credits ul').append(...CREDITS.map(([sujet, auteur, licence, page]) => { const li = document.createElement('li'), a = document.createElement('a'); a.href = page; a.target = '_blank'; a.rel = 'noopener'; a.textContent = `${auteur}, ${licence}`; li.append(`${sujet} : `, a); return li; }));
  $('#apropos-b').addEventListener('click', () => $('#apropos').showModal());
  const b = $('#demarrer');
  await Promise.race([monde.pret, new Promise((ok) => { setTimeout(ok, 4000); })]);
  b.disabled = false; b.querySelector('span').textContent = 'Démarrer la session du G20'; etat('survol');
  b.addEventListener('click', async () => { b.disabled = true; etat('descente'); if (await rig.descendre()) { ouvrirTable(); reprendre(); } }, { once: true });
  // Page rechargée : on retrouve son siège s'il est toujours libre.
  function reprendre() { let s = null; try { s = sessionStorage.getItem('g20-siege'); } catch { /* rien */ } if (s && parId[s]?.jouable && !prof) setTimeout(() => choisir(parId[s].i), 900); }
  window.__g20 = { monde, reseau, choisir, revenir };
}

lancer().catch((e) => {
  console.error(e);
  const b = $('#demarrer'); b.disabled = true; b.querySelector('span').textContent = 'La salle 3D ne peut pas s’afficher sur ce navigateur';
  etat('survol');
});
