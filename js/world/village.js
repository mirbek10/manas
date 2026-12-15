// =====================================================================
//  village.js — аил в центре карты: юрты, загон для овец, барьеры
// =====================================================================
G.Village = (() => {
  const { scene } = G.World;
  const U = G.U, T = G.Terrain;
  const RADIUS = 34; // внутри аила волки не нападают
  const PEN = { x: 24, z: 16, half: 7, gate: { x: 14, z: 16 } };

  T.makeCamp(-19, -12);
  T.makeCamp(19, -17);

  const wood = new THREE.MeshLambertMaterial({ color: 0x8a5a2b });
  const red = new THREE.MeshLambertMaterial({ color: 0xc0392b });
  const white = new THREE.MeshLambertMaterial({ color: 0xf5efe0 });

  /** Забор от точки A до B; его можно перепрыгнуть */
  function fence(x1, z1, x2, z2, rail = wood) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ang = Math.atan2(x2 - x1, z2 - z1);
    const n = Math.max(1, Math.round(len / 2.4));
    for (let i = 0; i <= n; i++) {
      const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.3, 0.25), wood);
      post.position.set(x, U.groundY(x, z) + 0.65, z);
      post.castShadow = true;
      scene.add(post);
    }
    const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    for (const h of [0.6, 1.1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, len), rail);
      r.position.set(mx, U.groundY(mx, mz) + h, mz);
      r.rotation.y = ang;
      r.castShadow = true;
      scene.add(r);
    }
    const steps = Math.ceil(len);
    for (let i = 0; i <= steps; i++) {
      T.colliders.push({ x: x1 + (x2 - x1) * i / steps, z: z1 + (z2 - z1) * i / steps, r: 0.5, h: 1.1 });
    }
  }

  // Загон с воротами на западной стороне
  const { x: px, z: pz, half: k } = PEN;
  fence(px + k, pz - k, px + k, pz + k);
  fence(px - k, pz - k, px + k, pz - k);
  fence(px - k, pz + k, px + k, pz + k);
  fence(px - k, pz - k, px - k, pz - 3);
  fence(px - k, pz + 3, px - k, pz + k);

  // Дорожка с барьерами
  const hurdles = [-18, -31, -44, -57, -70].map(x => {
    fence(x, 39, x, 49, red);
    return { x, z: 44, half: 5.5 };
  });
  // Флажки на старте и финише
  for (const x of [-10, -78]) {
    for (const z of [39, 49]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4, 6), white);
      pole.position.set(x, U.groundY(x, z) + 2, z);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.06), red);
      flag.position.set(x + 0.65, U.groundY(x, z) + 3.6, z);
      scene.add(pole, flag);
    }
  }

  let lastX = 0;
  return {
    RADIUS, PEN, hurdles,
    contains: (x, z) => Math.hypot(x, z) < RADIUS,
    reset() { lastX = 0; },
    /** true, если в этом кадре игрок перелетел барьер */
    checkHurdle(s) {
      const prev = lastX;
      lastX = s.x;
      if (s.jy <= 0) return false;
      return hurdles.some(h => Math.abs(s.z - h.z) < h.half && (prev - h.x) * (s.x - h.x) < 0);
    },
  };
})();
