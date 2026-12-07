// =====================================================================
//  arrows.js — стрельба из лука с баллистикой и помощью в прицеливании
// =====================================================================
G.Arrows = (() => {
  const { scene } = G.World;
  const U = G.U, P = G.CONFIG.player;
  const GRAV = 22;
  const list = [];

  const geo = new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5);
  geo.rotateX(Math.PI / 2);
  const tipGeo = new THREE.ConeGeometry(0.09, 0.25, 5);
  tipGeo.rotateX(Math.PI / 2); tipGeo.translate(0, 0, 0.9);
  const featherGeo = new THREE.BoxGeometry(0.02, 0.18, 0.3);
  featherGeo.translate(0, 0, -0.7);
  const shaftMat = new THREE.MeshLambertMaterial({ color: 0x3b2a1a });
  const tipMat = new THREE.MeshLambertMaterial({ color: 0x999999 });
  const featherMat = new THREE.MeshLambertMaterial({ color: 0xd62718 });

  function makeMesh() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, shaftMat), new THREE.Mesh(tipGeo, tipMat), new THREE.Mesh(featherGeo, featherMat));
    return g;
  }

  /** Найти цель в конусе перед всадником */
  function findTarget(origin, heading, cone) {
    let best = null, bestScore = Infinity;
    const cands = G.Wolves.aimPoints().concat(G.Targets.aimPoints());
    for (const c of cands) {
      const dx = c.x - origin.x, dz = c.z - origin.z;
      const d = Math.hypot(dx, dz);
      if (d < 3 || d > 70) continue;
      const diff = Math.abs(U.angleDiff(heading, Math.atan2(dx, dz)));
      if (diff > cone) continue;
      const score = diff * 40 + d * (c.priority || 1);
      if (score < bestScore) { bestScore = score; best = c; }
    }
    return best;
  }

  function shoot(player, cone) {
    const s = player.s;
    if (s.fireCd > 0) return 'cooldown';
    if (s.arrows <= 0) { s.fireCd = 0.6; return 'empty'; }
    s.fireCd = P.fireDelay;
    s.arrows--;

    const fwd = player.forward;
    const origin = new THREE.Vector3(s.x, s.y + 3.4, s.z).addScaledVector(fwd, 1.5);
    const v = new THREE.Vector3();
    const target = findTarget(origin, s.heading, cone);

    if (target) {
      // Баллистический расчёт: попасть в точку цели
      const dx = target.x - origin.x, dz = target.z - origin.z;
      const d = Math.hypot(dx, dz);
      const hs = P.arrowSpeed;
      const T = d / hs;
      // Упреждение для движущейся цели
      // Разброс: на скаку и на дистанции стрелять труднее
      const spread = 0.2 + Math.abs(s.speed) * 0.022 + d * 0.006;
      const lx = target.x + (target.vx || 0) * T + U.rand(-spread, spread);
      const lz = target.z + (target.vz || 0) * T + U.rand(-spread, spread) * 0.3;
      const ly = target.y + U.rand(-spread, spread);
      const ld = Math.hypot(lx - origin.x, lz - origin.z);
      const T2 = ld / hs;
      v.set((lx - origin.x) / T2, 0, (lz - origin.z) / T2);
      v.y = (ly - origin.y + 0.5 * GRAV * T2 * T2) / T2;
    } else {
      v.copy(fwd).multiplyScalar(P.arrowSpeed);
      v.y = 9;
      v.addScaledVector(fwd, Math.max(0, s.speed) * 0.3); // скорость коня передаётся стреле
    }

    const m = makeMesh();
    m.position.copy(origin);
    m.traverse(o => { o.castShadow = true; });
    scene.add(m);
    list.push({ m, v, life: 4, stuck: 0 });
    player.model.recoil();
    G.Audio.play('shoot');
    return 'ok';
  }

  function update(dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const a = list[i];
      if (a.stuck > 0) {          // застрявшая в земле стрела
        a.stuck -= dt;
        if (a.stuck <= 0) { scene.remove(a.m); list.splice(i, 1); }
        continue;
      }
      a.v.y -= GRAV * dt;
      a.m.position.addScaledVector(a.v, dt);
      a.m.lookAt(a.m.position.clone().add(a.v));
      a.life -= dt;

      const p = a.m.position;
      if (G.Wolves.hitTest(p) || G.Targets.hitTest(p)) {
        scene.remove(a.m); list.splice(i, 1);
        continue;
      }
      if (p.y < U.groundY(p.x, p.z)) {
        a.stuck = 3;
        p.y = U.groundY(p.x, p.z) + 0.2;
        continue;
      }
      if (a.life < 0) { scene.remove(a.m); list.splice(i, 1); }
    }
  }

  function clear() {
    list.forEach(a => scene.remove(a.m));
    list.length = 0;
  }

  return { shoot, update, clear };
})();
