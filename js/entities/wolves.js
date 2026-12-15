// =====================================================================
//  wolves.js — волки: бродят, преследуют, кусают, боятся костров.
//  Ночью их больше, а иногда появляется вожак стаи.
// =====================================================================
G.Wolves = (() => {
  const { scene } = G.World;
  const U = G.U, C = G.CONFIG.wolves, W = G.CONFIG.world;
  const list = [];
  let spawnT = 3, wasNight = false, leaderSpawned = false;
  let diff = G.CONFIG.difficulty.normal;

  const greyMat = new THREE.MeshLambertMaterial({ color: 0x6d6a66 });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x3a3836 });
  const leaderMat = new THREE.MeshLambertMaterial({ color: 0x2b2a33 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd23a });

  function makeModel(leader) {
    const g = new THREE.Group();
    const coat = leader ? leaderMat : greyMat;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 2), coat);
    body.position.y = 1.1;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.7), coat);
    head.position.set(0, 1.45, 1.2);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.5), darkMat);
    snout.position.set(0, 1.32, 1.7);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 4), darkMat);
    earL.position.set(-0.18, 1.85, 1.1);
    const earR = earL.clone(); earR.position.x = 0.18;
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), eyeMat);
    eyeL.position.set(-0.16, 1.55, 1.56);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.16;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1, 5), coat);
    tail.position.set(0, 1.2, -1.3);
    tail.rotation.x = -2.2;
    g.add(body, head, snout, earL, earR, eyeL, eyeR, tail);
    const legs = [];
    for (const [x, z] of [[-0.25, 0.7], [0.25, 0.7], [-0.25, -0.7], [0.25, -0.7]]) {
      const pv = new THREE.Group();
      pv.position.set(x, 0.8, z);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.8, 0.18), darkMat);
      l.position.y = -0.4;
      pv.add(l);
      g.add(pv);
      legs.push(pv);
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    if (leader) g.scale.setScalar(1.5);
    return { g, legs, body };
  }

  function nearCamp(x, z, extra = 0) {
    return Math.hypot(x, z) < 40 + extra || G.Terrain.camps.some(c => Math.hypot(c.x - x, c.z - z) < 16 + extra);
  }

  function spawn(px, pz, leader = false) {
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2, r = U.rand(65, 110);
      const x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
      if (Math.hypot(x, z) > W.limit - 5 || nearCamp(x, z, 10)) continue;
      const mdl = makeModel(leader);
      scene.add(mdl.g);
      const w = {
        ...mdl, x, z, y: 0, vx: 0, vz: 0, heading: Math.random() * 6,
        hp: leader ? 6 : C.hp, leader, state: 'wander', wanderT: 0,
        biteCd: 0, step: 0, flash: 0, dying: 0,
      };
      list.push(w);
      if (G.Sky.isNight) G.Audio.play('howl');
      return w;
    }
    return null;
  }

  function update(dt, player) {
    const s = player.s;
    const night = G.Sky.isNight;
    if (night && !wasNight) leaderSpawned = false;
    wasNight = night;

    // --- Появление ---
    const max = Math.round((night ? C.maxNight : C.max) * diff.wolfMul);
    spawnT -= dt;
    if (spawnT <= 0 && list.filter(w => !w.dying).length < max) {
      spawnT = C.respawn / diff.wolfMul * (night ? 0.6 : 1);
      if (night && !leaderSpawned) {
        if (spawn(s.x, s.z, true)) { leaderSpawned = true; G.Game.toast('🐺 Вожак стаи вышел на охоту!', 'bad'); }
      } else spawn(s.x, s.z);
    }

    const playerSafe = G.Game.inCamp;
    const speed = (night ? C.nightSpeed : C.speed) * (0.85 + diff.wolfMul * 0.15);

    for (let i = list.length - 1; i >= 0; i--) {
      const w = list[i];

      // Гибель: заваливается и исчезает
      if (w.dying > 0) {
        w.dying -= dt;
        w.g.rotation.z = Math.min(Math.PI / 2, w.g.rotation.z + dt * 6);
        w.g.position.y -= dt * 0.6;
        if (w.dying <= 0) { scene.remove(w.g); list.splice(i, 1); }
        continue;
      }

      const dx = s.x - w.x, dz = s.z - w.z;
      const d = Math.hypot(dx, dz);
      const sense = night ? 75 : 45;

      // Слишком далеко — тихо исчезает
      if (d > 220) { scene.remove(w.g); list.splice(i, 1); continue; }

      let tx = 0, tz = 0, v = 0;
      if (playerSafe || nearCamp(w.x, w.z, -2)) {
        w.state = 'flee';
        tx = -dx; tz = -dz; v = speed * 0.8;
      } else if (d < sense) {
        w.state = 'chase';
        // Окружают: небольшое смещение в сторону для каждого волка
        const side = ((i % 3) - 1) * Math.min(6, d * 0.2);
        tx = dx + Math.cos(s.heading) * side; tz = dz - Math.sin(s.heading) * side;
        v = d < 2.6 ? 0 : speed;
      } else {
        w.state = 'wander';
        w.wanderT -= dt;
        if (w.wanderT <= 0) { w.wanderT = U.rand(2, 5); w.heading += U.rand(-1.5, 1.5); }
        tx = Math.sin(w.heading); tz = Math.cos(w.heading); v = 3;
      }

      const want = Math.atan2(tx, tz);
      w.heading += U.angleDiff(w.heading, want) * Math.min(1, dt * 6);
      w.vx = Math.sin(w.heading) * v;
      w.vz = Math.cos(w.heading) * v;
      w.x += w.vx * dt;
      w.z += w.vz * dt;
      const r = Math.hypot(w.x, w.z);
      if (r > W.limit) { w.x *= W.limit / r; w.z *= W.limit / r; }
      G.Terrain.collide(w, 0.8);
      w.y = U.groundY(w.x, w.z);

      // Укус
      w.biteCd = Math.max(0, w.biteCd - dt);
      if (d < (w.leader ? 3.6 : 2.9) && w.biteCd <= 0 && !playerSafe && s.jy < 1.2) {
        w.biteCd = 1.2;
        const dmg = C.damage * diff.dmgMul * (w.leader ? 1.6 : 1);
        G.Game.onPlayerBitten(dmg);
      }

      // Анимация
      w.step += v * dt * 1.6;
      const a = Math.sin(w.step) * Math.min(0.7, v * 0.07);
      w.legs[0].rotation.x = a; w.legs[3].rotation.x = a;
      w.legs[1].rotation.x = -a; w.legs[2].rotation.x = -a;
      w.g.position.set(w.x, w.y, w.z);
      w.g.rotation.y = w.heading;
      if (w.flash > 0) {
        w.flash -= dt;
        w.body.material = w.flash > 0 ? darkMat : (w.leader ? leaderMat : greyMat);
      }
    }
  }

  /** Попала ли стрела в волка */
  function hitTest(p) {
    for (const w of list) {
      if (w.dying > 0) continue;
      const sc = w.leader ? 1.5 : 1;
      const d = Math.hypot(p.x - w.x, (p.y - (w.y + 1.2 * sc)) * 1.3, p.z - w.z);
      if (d < 1.3 * sc) {
        w.hp--;
        w.flash = 0.15;
        // Отбрасывание
        w.x -= Math.sin(w.heading) * 1.2; w.z -= Math.cos(w.heading) * 1.2;
        const killed = w.hp <= 0;
        if (killed) w.dying = 1.2;
        G.Game.onWolfHit(w, killed, new THREE.Vector3(w.x, w.y + 1.4 * sc, w.z));
        return true;
      }
    }
    return false;
  }

  return {
    list, update, hitTest,
    setDifficulty(d) { diff = d; },
    aimPoints: () => list.filter(w => !w.dying).map(w => ({
      x: w.x, y: w.y + 1.1 * (w.leader ? 1.5 : 1), z: w.z, vx: w.vx, vz: w.vz, priority: 0.6,
    })),
    clear() {
      list.forEach(w => scene.remove(w.g));
      list.length = 0;
      spawnT = 4; leaderSpawned = false; wasNight = false;
    },
  };
})();
