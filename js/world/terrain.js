// =====================================================================
//  terrain.js — земля, горы, камни, деревья, трава, юрты-стоянки
//  Экспортирует G.Terrain: { colliders, camps }
// =====================================================================
G.Terrain = (() => {
  const { scene } = G.World;
  const U = G.U, Q = G.CONFIG.quality, W = G.CONFIG.world;
  const colliders = []; // { x, z, r } — препятствия
  const camps = [];     // стоянки: { x, z, fire }

  // ---------- Земля ----------
  const geo = new THREE.PlaneGeometry(W.size, W.size, 170, 170);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = [];
  const cGrass = new THREE.Color(0x8fb254), cDry = new THREE.Color(0xc2a862),
        cRock = new THREE.Color(0x8a8578), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = U.groundY(x, z);
    pos.setY(i, y);
    const k = (Math.sin(x * 0.011 + z * 0.017) + 1) / 2;
    tmp.copy(cGrass).lerp(cDry, k * 0.8);
    if (y > 12) tmp.lerp(cRock, U.clamp((y - 12) / 20, 0, 1));
    colors.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  ground.receiveShadow = true;
  scene.add(ground);

  // ---------- Горы на горизонте ----------
  const mtnMat = new THREE.MeshLambertMaterial({ color: 0x6e7f96, flatShading: true });
  const snowMat = new THREE.MeshLambertMaterial({ color: 0xf4f7fb, flatShading: true });
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2 + Math.random() * 0.12;
    const r = 385 + Math.random() * 45;
    const h = 70 + Math.random() * 90;
    const m = new THREE.Mesh(new THREE.ConeGeometry(h * 0.6 + Math.random() * 20, h, 7), mtnMat);
    m.position.set(Math.cos(a) * r, h / 2 - 8, Math.sin(a) * r);
    m.rotation.y = Math.random() * Math.PI;
    const snow = new THREE.Mesh(new THREE.ConeGeometry(h * 0.25, h * 0.3, 7), snowMat);
    snow.position.y = h * 0.35;
    m.add(snow);
    scene.add(m);
  }

  // ---------- Юрты-стоянки ----------
  const yurtWall = new THREE.MeshLambertMaterial({ color: 0xf5efe0 });
  const yurtRoof = new THREE.MeshLambertMaterial({ color: 0xe9e2cf });
  const bandMat = new THREE.MeshLambertMaterial({ color: 0xa23b1c });
  const doorMat = new THREE.MeshLambertMaterial({ color: 0x8a3b12 });
  const logMat = new THREE.MeshLambertMaterial({ color: 0x4a3020 });
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  const flagMat = new THREE.MeshLambertMaterial({ color: 0xd62718, side: THREE.DoubleSide });

  function makeCamp(x, z) {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.2, 3.2, 20), yurtWall);
    wall.position.y = 1.6;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.8, 20), yurtRoof);
    roof.position.y = 4.5;
    const band = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.18, 6, 24), bandMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 2.6;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2, 0.2), doorMat);
    door.position.set(0, 1, 4.1);
    const tunduk = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.12, 6, 16), bandMat);
    tunduk.rotation.x = Math.PI / 2;
    tunduk.position.y = 5.85;
    g.add(wall, roof, band, door, tunduk);

    // Костёр перед юртой
    const fire = new THREE.Group();
    fire.position.set(0, 0, 8);
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.6, 6), logMat);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = (i / 3) * Math.PI;
      log.position.y = 0.15;
      fire.add(log);
    }
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 7), fireMat);
    flame.position.y = 0.8;
    fire.add(flame);
    g.add(fire);

    // Флажок — видно издалека
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6, 6), logMat);
    pole.position.set(3, 3, 6);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), flagMat);
    flag.position.set(3.8, 5.4, 6);
    g.add(pole, flag);

    g.position.set(x, U.groundY(x, z), z);
    g.rotation.y = Math.atan2(-x, -z); // дверью к центру
    g.traverse(o => { if (o.isMesh && o !== flame) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(g);
    colliders.push({ x, z, r: 4.6, h: 99 });

    const fp = new THREE.Vector3();
    fire.getWorldPosition(fp);
    camps.push({ x, z, fx: fp.x, fz: fp.z, flame, flag });
  }
  [[0, 0], [-120, 90], [135, -60], [40, 190], [-150, -150], [170, 140]].forEach(([x, z]) => makeCamp(x, z));

  // ---------- Камни ----------
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x8b8680, flatShading: true });
  const busy = camps.map(c => [c.x, c.z]);
  for (let i = 0; i < 80; i++) {
    const [x, z] = U.freeSpot(busy, 14, 310, 20);
    if (Math.hypot(x, z) < 70) continue; // аил остаётся свободным
    const s = 0.6 + Math.random() * 1.6;
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s), rockMat);
    r.position.set(x, U.groundY(x, z) + s * 0.4, z);
    r.rotation.set(Math.random(), Math.random(), Math.random());
    r.castShadow = true;
    scene.add(r);
    if (s > 0.9) colliders.push({ x, z, r: s * 0.9, h: s });
  }

  // ---------- Деревья (тополя и ели) — instanced ----------
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 2, 6);
  const poplarGeo = new THREE.SphereGeometry(1, 7, 6); poplarGeo.scale(1, 2.6, 1);
  const pineGeo = new THREE.ConeGeometry(1.6, 4.5, 7);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x5a3d22 }), Q.trees);
  const crowns = new THREE.InstancedMesh(poplarGeo, new THREE.MeshLambertMaterial({ color: 0x5f8f3a, flatShading: true }), Q.trees);
  const pines = new THREE.InstancedMesh(pineGeo, new THREE.MeshLambertMaterial({ color: 0x2f5d3a, flatShading: true }), Q.trees);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p3 = new THREE.Vector3();
  let nPop = 0, nPine = 0;
  for (let i = 0; i < Q.trees; i++) {
    let [x, z] = U.freeSpot(busy, 12, 320, 20);
    if (Math.hypot(x, z) < 70) { const k = 75 / Math.max(1, Math.hypot(x, z)); x *= k; z *= k; }
    const y = U.groundY(x, z);
    const s = 0.8 + Math.random() * 0.6;
    p3.set(x, y + s, z); sc.set(s, s, s);
    trunks.setMatrixAt(i, m4.compose(p3, q, sc));
    const pine = Math.hypot(x, z) > 200 || Math.random() < 0.3;
    if (pine) { p3.set(x, y + 2 * s + 1.6 * s, z); pines.setMatrixAt(nPine++, m4.compose(p3, q, sc)); }
    else      { p3.set(x, y + 2 * s + 2 * s, z);   crowns.setMatrixAt(nPop++, m4.compose(p3, q, sc)); }
    colliders.push({ x, z, r: 0.7, h: 99 });
  }
  crowns.count = nPop; pines.count = nPine;
  [trunks, crowns, pines].forEach(m => { m.castShadow = true; scene.add(m); });

  // ---------- Трава — instanced пучки ----------
  const grassGeo = new THREE.ConeGeometry(0.12, 0.9, 3); grassGeo.translate(0, 0.45, 0);
  const grass = new THREE.InstancedMesh(grassGeo, new THREE.MeshLambertMaterial({ color: 0x6f9a3a }), Q.grass);
  const e = new THREE.Euler();
  for (let i = 0; i < Q.grass; i++) {
    const a = Math.random() * Math.PI * 2, r = 8 + Math.sqrt(Math.random()) * 280;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    e.set((Math.random() - 0.5) * 0.4, Math.random() * 3, (Math.random() - 0.5) * 0.4);
    q.setFromEuler(e);
    const s = 0.6 + Math.random() * 0.9;
    p3.set(x, U.groundY(x, z), z); sc.set(s, s, s);
    grass.setMatrixAt(i, m4.compose(p3, q, sc));
  }
  q.identity();
  scene.add(grass);

  // ---------- Мягкое выталкивание из препятствий ----------
  function collide(obj, radius, jump = 0) {
    for (const c of colliders) {
      if (jump > c.h * 0.6) continue; // перепрыгнули
      const dx = obj.x - c.x, dz = obj.z - c.z;
      const d = Math.hypot(dx, dz), min = c.r + radius;
      if (d < min && d > 0.0001) {
        obj.x = c.x + dx / d * min;
        obj.z = c.z + dz / d * min;
      }
    }
  }

  /** Анимация костров и флажков */
  function update(t) {
    for (const c of camps) {
      c.flame.scale.set(1 + Math.sin(t * 13 + c.x) * 0.12, 1 + Math.sin(t * 17 + c.z) * 0.2, 1);
      c.flag.rotation.y = Math.sin(t * 3 + c.x) * 0.3;
    }
  }

  return { colliders, camps, collide, update, makeCamp };
})();
