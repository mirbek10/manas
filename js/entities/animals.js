// =====================================================================
//  animals.js — скот аила: овцы, коровы, кони, собака и отбившиеся овцы
// =====================================================================
G.Animals = (() => {
  const { scene } = G.World;
  const U = G.U;
  const list = [];
  const M = c => new THREE.MeshLambertMaterial({ color: c });
  const wool = M(0xf2eee4), dark = M(0x2d241d), brown = M(0x8a5a35), bay = M(0x5d3a22), tan = M(0xb98a52);

  const KINDS = {
    sheep: { body: [0.9, 0.8, 1.3], coat: wool, head: dark, leg: 0.55, speed: 1.2 },
    cow:   { body: [1.2, 1.1, 2.2], coat: brown, head: brown, leg: 0.9, speed: 0.9 },
    horse: { body: [1, 0.9, 2.2], coat: bay, head: bay, leg: 1.3, speed: 1.6 },
    dog:   { body: [0.45, 0.45, 0.9], coat: tan, head: tan, leg: 0.45, speed: 3 },
  };

  function makeModel(kind) {
    const K = KINDS[kind], [w, h, d] = K.body;
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), K.coat);
    body.position.y = K.leg + h / 2;
    const neck = new THREE.Group();
    neck.position.set(0, K.leg + h * 0.75, d / 2);
    const head = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, h * 0.55, d * 0.35), K.head);
    head.position.set(0, h * 0.25, d * 0.14);
    neck.add(head);
    g.add(body, neck);
    const legs = [];
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const pv = new THREE.Group();
      pv.position.set(x * w * 0.32, K.leg, z * d * 0.36);
      const l = new THREE.Mesh(new THREE.BoxGeometry(w * 0.18, K.leg, w * 0.18), dark);
      l.position.y = -K.leg / 2;
      pv.add(l);
      g.add(pv);
      legs.push(pv);
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(g);
    return { g, neck, legs };
  }

  function add(kind, hx, hz, radius, state = 'graze') {
    const a = {
      kind, ...makeModel(kind), hx, hz, radius, state,
      x: hx + U.rand(-radius, radius) * 0.6, z: hz + U.rand(-radius, radius) * 0.6,
      heading: Math.random() * 6, t: U.rand(0, 4), moving: false, step: 0, gated: false,
    };
    list.push(a);
    return a;
  }

  function reset() {
    list.forEach(a => scene.remove(a.g));
    list.length = 0;
    const P = G.Village.PEN;
    for (let i = 0; i < 4; i++) add('sheep', P.x, P.z, 5);
    for (let i = 0; i < 3; i++) add('cow', 10, -34, 9);
    for (let i = 0; i < 3; i++) add('horse', -34, 4, 8);
    add('dog', 2, 12, 12);
  }

  /** Отбившиеся овцы для задания */
  function spawnLost(n) {
    const P = G.Village.PEN;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + U.rand(-0.4, 0.4), r = U.rand(65, 95);
      const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      const s = add('sheep', x, z, 3, 'lost');
      s.x = x; s.z = z;
    }
  }

  function steer(a, tx, tz, speed, dt) {
    a.heading += U.angleDiff(a.heading, Math.atan2(tx - a.x, tz - a.z)) * Math.min(1, dt * 6);
    a.x += Math.sin(a.heading) * speed * dt;
    a.z += Math.cos(a.heading) * speed * dt;
    a.moving = speed > 0;
    a.step += speed * dt * 3;
  }

  function update(dt, player) {
    const P = G.Village.PEN;
    for (const a of list) {
      const K = KINDS[a.kind];
      const d = player ? Math.hypot(player.x - a.x, player.z - a.z) : 999;

      if (a.state === 'lost' && d < 7) {
        a.state = 'follow';
        G.Audio.play('sheep');
        G.Game.toast('🐑 Овца пошла за тобой. Веди её в аил!');
      }

      if (a.state === 'follow') {
        if (d > 40) a.state = 'lost';
        steer(a, player.x, player.z, d > 3.5 ? 12 : 0, dt);
        if (Math.hypot(a.x - P.x, a.z - P.z) < 22) { a.state = 'return'; a.gated = false; }
      } else if (a.state === 'return') {
        // Сначала к воротам, потом внутрь загона
        const to = a.gated ? P : P.gate;
        steer(a, to.x, to.z, 9, dt);
        const left = Math.hypot(a.x - to.x, a.z - to.z);
        if (!a.gated && left < 1.5) a.gated = true;
        else if (a.gated && left < 3) {
          Object.assign(a, { state: 'graze', hx: P.x, hz: P.z, radius: 5 });
          G.Game.onSheepHome(new THREE.Vector3(a.x, 2.5, a.z));
        }
      } else {
        a.t -= dt;
        if (a.t <= 0) {
          a.t = U.rand(2, 6);
          a.moving = Math.random() < (a.kind === 'dog' ? 0.8 : 0.45);
          a.heading = Math.hypot(a.x - a.hx, a.z - a.hz) > a.radius
            ? Math.atan2(a.hx - a.x, a.hz - a.z)
            : Math.random() * Math.PI * 2;
        }
        if (a.moving) {
          a.x += Math.sin(a.heading) * K.speed * dt;
          a.z += Math.cos(a.heading) * K.speed * dt;
          a.step += K.speed * dt * 3;
          // Не выходить за пределы своего участка
          if (Math.hypot(a.x - a.hx, a.z - a.hz) > a.radius) a.heading = Math.atan2(a.hx - a.x, a.hz - a.z);
        }
      }

      const swing = a.moving ? Math.sin(a.step) * 0.5 : 0;
      a.legs[0].rotation.x = a.legs[3].rotation.x = swing;
      a.legs[1].rotation.x = a.legs[2].rotation.x = -swing;
      a.neck.rotation.x = !a.moving && a.state === 'graze' && a.kind !== 'dog' ? 0.9 : 0; // щиплет траву
      a.g.position.set(a.x, U.groundY(a.x, a.z), a.z);
      a.g.rotation.y = a.heading;
    }
  }

  return {
    list, reset, update, spawnLost,
    lost: () => list.filter(a => a.state === 'lost' || a.state === 'follow'),
  };
})();
