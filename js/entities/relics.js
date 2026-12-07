// =====================================================================
//  relics.js — золотые реликвии со световым столбом. Каждая — факт и вопрос.
//  В каждой игре выбирается случайный набор фактов и новые места.
// =====================================================================
G.Relics = (() => {
  const { scene } = G.World;
  const U = G.U;
  const PER_GAME = 8;
  const list = [];

  const geo = new THREE.OctahedronGeometry(0.75);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffc83d, emissive: 0xaa6600, metalness: 0.6, roughness: 0.3 });
  const beamGeo = new THREE.CylinderGeometry(0.5, 0.9, 40, 10, 1, true);
  beamGeo.translate(0, 20, 0);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const ringGeo = new THREE.RingGeometry(1.6, 2, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.6, side: THREE.DoubleSide });

  function clear() {
    list.forEach(r => scene.remove(r.g));
    list.length = 0;
  }

  function spawnAll() {
    clear();
    const facts = U.shuffle(G.FACTS).slice(0, PER_GAME);
    const taken = G.Terrain.camps.map(c => [c.x, c.z]).concat([[0, 22]]);
    facts.forEach((fact, i) => {
      // Каждая следующая реликвия чуть дальше — путь постепенно расширяется
      const radius = 70 + (i / PER_GAME) * 230;
      let x, z;
      for (let k = 0; k < 50; k++) {
        const a = Math.random() * Math.PI * 2, r = U.rand(radius * 0.6, radius);
        x = Math.cos(a) * r; z = Math.sin(a) * r;
        if (taken.every(p => Math.hypot(p[0] - x, p[1] - z) > 40)) break;
      }
      taken.push([x, z]);
      const g = new THREE.Group();
      const y = U.groundY(x, z);
      g.position.set(x, y, z);
      const gem = new THREE.Mesh(geo, mat);
      gem.position.y = 2.2;
      gem.castShadow = true;
      const beam = new THREE.Mesh(beamGeo, beamMat);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 0.15;
      g.add(gem, beam, ring);
      scene.add(g);
      list.push({ g, gem, ring, fact, x, z, taken: false });
    });
  }

  /** Возвращает реликвию, к которой подъехал игрок (или null) */
  function update(dt, t, px, pz) {
    let found = null;
    for (const r of list) {
      if (r.taken) continue;
      r.gem.rotation.y += dt * 1.5;
      r.gem.position.y = 2.2 + Math.sin(t * 2 + r.x) * 0.3;
      r.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.12);
      if (!found && Math.hypot(r.x - px, r.z - pz) < 3.2) found = r;
    }
    return found;
  }

  function take(r) {
    r.taken = true;
    scene.remove(r.g);
  }

  return {
    list, spawnAll, update, take, clear,
    get total() { return list.length; },
    get collected() { return list.filter(r => r.taken).length; },
    nearest(px, pz) {
      let best = null, bd = Infinity;
      for (const r of list) {
        if (r.taken) continue;
        const d = Math.hypot(r.x - px, r.z - pz);
        if (d < bd) { bd = d; best = r; }
      }
      return best ? { r: best, d: bd } : null;
    },
  };
})();
