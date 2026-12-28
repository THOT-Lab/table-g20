// Règles d'attribution des sièges, sans serveur ni horloge commune.
// Chaque navigateur applique la même règle aux mêmes états : tous arrivent au même résultat.

/** Un état valide : { s: id du siège ou null, c: confirmé, n: compteur croissant }. */
export function lire(texte, jouables) {
  if (!texte || texte.length > 200) return null;
  try {
    const e = JSON.parse(texte);
    if (!e || typeof e !== 'object' || !Number.isSafeInteger(e.n) || e.n < 0) return null;
    if (e.s !== null && !jouables.includes(e.s)) return null;
    return { s: e.s, c: e.c === true, n: e.n };
  } catch { return null; }
}

/** a l'emporte-t-il sur b ? Confirmé avant provisoire, puis plus petit identifiant. */
export const prioritaire = (a, b) => (a.c !== b.c ? a.c : a.id < b.id);

/** clients : Map id -> {s, c}. Renvoie Map siège -> id du titulaire. */
export function attribuer(clients) {
  const r = new Map();
  for (const [id, e] of clients) {
    if (!e.s) continue;
    const x = { id, c: e.c }, t = r.get(e.s);
    if (!t || prioritaire(x, t)) r.set(e.s, x);
  }
  return new Map([...r].map(([s, x]) => [s, x.id]));
}
