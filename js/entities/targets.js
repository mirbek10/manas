// =====================================================================
//  targets.js — мишени для стрельбы (обычные и движущиеся)
// =====================================================================
G.Targets = (() => {
  const { scene } = G.World;
  const U = G.U;
  const list = [];

  const LAYERS = [{ r: 1.2, c: 0xffffff }, { r: 0.8, c: 0xc0392b }, { r: 0.4, c: 0xf1c40f }];
  const postMat = new THREE.MeshLambertMaterial({ color: 0x2d1d12 });
  const layerMats = LAYERS.map(l => new THREE.MeshLambertMaterial({ color: l.c, side: THREE.DoubleSide }));

  // [x, z, движется?]
  const SPOTS = [[-25, -40, 0], [50, -10, 0], [-60, 15, 0], [15, -95, 1], [-95, -60, 1], [95, 60, 0], [-40, 140, 1], [110, -130, 1]];

  for (const [x, z, moving] of SPOTS) {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.4, 8), postMat);
    post.position.y = 1.7;
    post.castShadow = true;
    const disc = new THREE.Group();
    disc.position.y = 3.4;
    LAYERS.forEach((l, i) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(l.r, 28), layerMats[i]);
      m.position.z = 0.02 * i;
      disc.add(m);
    });
    const back = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.1, 28), postMat);
    back.rotation.x = Math.PI / 2;
    back.position.z = -0.06;
    disc.add(back);
    g.add(post, disc);
    scene.add(g);
    list.push({ g, disc, bx: x, bz: z, x, z, y: 0, moving: !!moving, phase: Math.random() * 6, cd: 0, pulse: 0, vx: 0 });
  }

  function update(dt, t, px, pz) {
    for (const tg of list) {
      const ox = tg.x;
      tg.x = tg.moving ? tg.bx + Math.sin(t * 0.9 + tg.phase) * 7 : tg.bx;
      tg.z = tg.bz;
      tg.vx = (tg.x - ox) / Math.max(dt, 1e-4);
      tg.y = U.groundY(tg.x, tg.z);
      tg.g.position.set(tg.x, tg.y, tg.z);
      tg.g.rotation.y = Math.atan2(px - tg.x, pz - tg.z); // лицом к игроку

      tg.cd = Math.max(0, tg.cd - dt);
      tg.pulse = Math.max(0, tg.pulse - dt);
      tg.disc.rotation.x = tg.cd > 0 ? -Math.min(1.4, tg.cd * 3) : 0; // опрокинута после попадания
      tg.disc.scale.setScalar(1 + tg.pulse * 0.6);
    }
  }

  /** Проверка попадания; возвращает true, если стрела поглощена */
  function hitTest(p) {
    for (const tg of list) {
      if (tg.cd > 0) continue;
      const d = Math.hypot(p.x - tg.x, p.y - (tg.y + 3.4), p.z - tg.z);
      if (d < 1.35) {
        const ring = d < 0.45 ? 3 : d < 0.85 ? 2 : 1;
        tg.cd = 2.5; tg.pulse = 0.35;
        G.Game.onTargetHit(ring, tg.moving, new THREE.Vector3(tg.x, tg.y + 3.4, tg.z));
        return true;
      }
    }
    return false;
  }

  return {
    list, update, hitTest,
    aimPoints: () => list.filter(t => t.cd <= 0).map(t => ({ x: t.x, y: t.y + 3.4, z: t.z, vx: t.vx, vz: 0, priority: 1.4 })),
    reset() { list.forEach(t => { t.cd = 0; t.pulse = 0; }); },
  };
})();
