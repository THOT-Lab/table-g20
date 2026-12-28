import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { construireSalle } from './salle.js';
import { Camera } from './camera.js';

export function creerMonde(canvas, { reduit }) {
  const rendu = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap;
  rendu.toneMapping = THREE.NeutralToneMapping; rendu.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#d6ccbb');
  const pm = new THREE.PMREMGenerator(rendu); scene.environment = pm.fromScene(new RoomEnvironment(), 0.05).texture; scene.environmentIntensity = 0.36;
  const cam = new THREE.PerspectiveCamera(40, 1, 0.06, 90);
  const rig = new Camera(cam, reduit);

  // Le plafond éclaire toute la salle : quatre sources croisées fondent les ombres.
  scene.add(new THREE.HemisphereLight('#ffffff', '#e2d3bf', 1.3));
  for (const [x, z, k] of [[-5, -7, 0.6], [6, -6, 0.5], [5, 8, 0.55], [-6, 6, 0.5]]) {
    const l = new THREE.DirectionalLight('#fff8ee', k); l.position.set(x, 13, z); l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048); l.shadow.radius = 5; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.025;
    Object.assign(l.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 3, far: 26 });
    l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; scene.add(l);
  }
  const salle = construireSalle(scene);
  salle.pret.then(() => scene.traverse((o) => { if (o.isDirectionalLight) o.shadow.needsUpdate = true; }));

  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  const taille = () => { const w = window.innerWidth, h = window.innerHeight; rendu.setPixelRatio(ratio); rendu.setSize(w, h, false); rig.taille(w, h); };
  taille(); window.addEventListener('resize', taille);

  const rayon = new THREE.Raycaster(), zones = salle.persos.map((p) => p.zone), v = new THREE.Vector3();
  const monde = {
    rendu, scene, cam, rig, ...salle, ratio: () => ratio,
    viser(x, y) { rayon.setFromCamera({ x: (x / window.innerWidth) * 2 - 1, y: -(y / window.innerHeight) * 2 + 1 }, cam); const h = rayon.intersectObjects(zones, false)[0]; return h ? h.object.userData.i : -1; },
    ecranDe(i, y = 1.55) { const p = salle.persos[i].groupe.position; v.set(p.x, y, p.z).project(cam); return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight, devant: v.z < 1 }; },
    survole: -1, assis: -1, images: 0,
    demarrer(avant) {
      let dernier = performance.now(), cumul = 0, n = 0;
      const w = new THREE.Vector3(), teinte = 1;
      const boucle = (t) => {
        const dt = Math.max(0, (t - dernier) / 1000); dernier = t; monde.images++;
        rig.maj(dt); avant(dt);
        for (const p of salle.persos) {
          const sur = p.i === monde.survole && p.i !== monde.assis, moi = p.i === monde.assis;
          p.lueur += ((sur ? 1 : 0) - p.lueur) * Math.min(1, dt * 9); p.mat.color.setScalar(teinte * (1 + 0.16 * p.lueur));
          // Chacun se tourne un peu vers celui qui regarde : la photo reste toujours vue de face.
          w.copy(cam.position); p.groupe.worldToLocal(w);
          const a = Math.atan2(w.x, w.z), d = Math.abs(a), haut = cam.position.y > 6;
          // De face jusqu'au profil, puis de dos : la rotation s'inverse sans à-coup.
          const but = haut || moi ? 0 : Math.sign(a) * (d < 1.75 ? Math.min(d, 1.1) : THREE.MathUtils.mapLinear(Math.min(d, 2.55), 1.75, 2.55, 1.1, -0.5) * (d > 2.55 ? (Math.PI - d) / 0.59 : 1));
          p.regard += (but - p.regard) * Math.min(1, dt * 3); p.buste.rotation.y = p.regard; p.buste.position.z = 0.02;
          if (moi || p.net) { const k = moi ? rig.epaule() : 0; p.net = k > 0; p.gens.premierPlan?.(k); }
        }
        rendu.render(scene, cam);
        // Si la machine peine, on réduit la définition plutôt que la fluidité.
        if (dt > 0 && dt < 0.25) { cumul += dt; n++; }
        if (n === 90) { if (cumul / n > 0.027 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.78); taille(); } cumul = 0; n = 0; }
        requestAnimationFrame(boucle);
      };
      requestAnimationFrame(boucle);
    },
  };
  return monde;
}
