# La table du G20

Application de cours de géopolitique. Vingt élèves prennent chacun un siège au sommet du G20 de Miami (14 et 15 décembre 2026) et défendent un pays.

**Ouvrir : https://thot-lab.github.io/table-g20/**

## Déroulé

1. Vue de dessus, bouton « Démarrer la session du G20 ».
2. La caméra descend au milieu de la table et tourne lentement devant les dirigeants.
3. Au survol, la rotation s’arrête et le pays s’affiche. Un clic prend le siège.
4. La caméra passe dans le dos du dirigeant et adopte son point de vue. La fiche du pays s’écrit à gauche.
5. Les autres participants voient aussitôt le siège pris. Il se libère quand on le rend ou qu’on ferme la page.

## Adresses utiles

| Adresse | Usage |
| --- | --- |
| `?salle=groupe-a` | une salle séparée par groupe (lettres, chiffres, tirets) |
| `?prof` | mode enseignant : ouvrir toutes les fiches sans réserver de siège |

Les deux se combinent : `?salle=groupe-a&prof`.

## Contenu

- `src/data/pays.js` : les vingt fiches. Le texte se modifie directement ici.
- `src/data/sources.js` : les pages citées.
- `src/data/sieges.js` : le plan de table (37 places) et la fonction de chacun.
- `src/data/credits.js` et `public/photos/CREDITS.md` : origine et licence de chaque photo.
- `outils/photos/` : scripts qui ont détouré les dirigeants et redressé les murs (macOS, Python avec numpy, scipy et Pillow).

Les faits et citations renvoient à une source. « Fondements », « Analyse », « À dire » et « Ce qu’on va vous opposer » sont des propositions pédagogiques à relire. Le plan de table est reconstitué d’après des photos de presse et peut comporter des erreurs. Les photos incluses sont officielles ou sous licence libre : voir `public/photos/CREDITS.md`. Les photos d’agence n’ont servi que de référence et ne sont pas dans ce dépôt.

## Temps réel

Pas de serveur ni de compte : les réservations passent par deux relais MQTT publics en parallèle (EMQX et HiveMQ). Seuls circulent un identifiant tiré au hasard et un code de pays. Ces relais sont gratuits et sans garantie, et un réseau d’école peut bloquer leurs ports (8084 et 8884) : à essayer sur place. Sans connexion, l’application reste utilisable mais les sièges ne sont plus synchronisés. Toute personne connaissant l’adresse peut prendre un siège.

## Développement

```bash
npm install
npm run dev              # http://127.0.0.1:5320
npm test                 # données et règle d'attribution
node tests/classe.mjs    # vingt élèves simulés sur les vrais relais
npm run test:navigateur  # parcours complet dans Chrome, serveur lancé
npm run build
```

Chaque envoi sur `main` publie le site par GitHub Actions.

Drapeaux : [flag-icons](https://github.com/lipis/flag-icons) (MIT). Polices : Libre Caslon et Public Sans (OFL). 3D : three.js (MIT).
