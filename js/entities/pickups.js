// =====================================================================
//  pickups.js — предметы на земле: колчаны со стрелами и чаши кымыза
// =====================================================================
G.Pickups = (() => {
  const { scene } = G.World;
  const U = G.U;
  const list = [];
  const TYPES = {
    arrows: { count: 10, respawn: 25 },
    kymyz:  { count: 6,  respawn: 40 },
  };

  const quiverMat = new THREE.MeshLambertMaterial({ color: 0x8a3b12 });
  const shaftMat = new THREE.MeshLambertMaterial({ color: 0xd62718 });
  const bowlMat = new THREE.MeshLambertMaterial({ color: 0x9b6a3a });
  const milkMat = new THREE.MeshLambertMaterial({ color: 0xfaf6ea });

  function makeMesh(type) {
    const g = new THREE.Group();
    if (type === 'arrows') {
      const q = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 1.2, 8), quiverMat);
      g.add(q);
      for (let i = 0; i < 4; i++) {
        const a = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), shaftMat);
        a.position.set((i % 2 - 0.5) * 0.2, 0.8, (i < 2 ? -0.5 : 0.5) * 0.2);
        g.add(a);
      }
    } else {
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bowlMat);
      bowl.rotation.x = Math.PI;
      bowl.material.side = THREE.DoubleSide;
      const milk = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), milkMat);
      milk.rotation.x = -Math.PI / 2;
      milk.position.y = -0.05;
      g.add(bowl, milk);
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  function place(p) {
    const [x, z] = U.freeSpot(G.Terrain.camps.map(c => [c.x, c.z]), 20, 300, 30);
    p.x = x; p.z = z; p.active = true; p.timer = 0;
    p.g.position.set(x, U.groundY(x, z) + 0.9, z);
    p.g.visible = true;
  }

  function spawnAll() {
    list.forEach(p => scene.remove(p.g));
    list.length = 0;
    for (const type in TYPES) {
      for (let i = 0; i < TYPES[type].count; i++) {
        const g = makeMesh(type);
        scene.add(g);
        const p = { type, g, x: 0, z: 0, active: true, timer: 0 };
        place(p);
        list.push(p);
      }
    }
  }

  /** Возвращает список подобранных за кадр */
  function update(dt, t, px, pz) {
    const got = [];
    for (const p of list) {
      if (!p.active) {
        p.timer -= dt;
        if (p.timer <= 0) place(p);
        continue;
      }
      p.g.rotation.y += dt * 1.2;
      p.g.position.y = U.groundY(p.x, p.z) + 0.9 + Math.sin(t * 2.5 + p.x) * 0.15;
      if (Math.hypot(p.x - px, p.z - pz) < 2.6) {
        p.active = false;
        p.g.visible = false;
        p.timer = TYPES[p.type].respawn;
        got.push(p.type);
      }
    }
    return got;
  }

  return { list, spawnAll, update };
})();
