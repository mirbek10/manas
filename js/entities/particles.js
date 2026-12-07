// =====================================================================
//  particles.js — искры, перья, пыль из-под копыт (пул частиц)
// =====================================================================
G.Particles = (() => {
  const { scene } = G.World;
  const MAX = G.isMobile ? 160 : 320;
  const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  const pool = [];
  const mats = {};

  function mat(color) {
    if (!mats[color]) mats[color] = new THREE.MeshBasicMaterial({ color });
    return mats[color];
  }

  function get() {
    let p = pool.find(p => p.life <= 0);
    if (!p) {
      if (pool.length >= MAX) return null;
      p = { m: new THREE.Mesh(geo), v: new THREE.Vector3(), life: 0, max: 1, grav: 0 };
      scene.add(p.m);
      pool.push(p);
    }
    return p;
  }

  /** Взрыв частиц в точке */
  function burst(pos, color, n = 14, speed = 6, { grav = 14, life = 0.8, size = 1 } = {}) {
    for (let i = 0; i < n; i++) {
      const p = get();
      if (!p) return;
      p.m.material = mat(color);
      p.m.position.copy(pos);
      p.m.scale.setScalar(size * (0.6 + Math.random() * 0.8));
      p.v.set(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.5 + Math.random()));
      p.life = p.max = life * (0.7 + Math.random() * 0.6);
      p.grav = grav;
      p.m.visible = true;
    }
  }

  function dust(x, y, z) {
    const p = get();
    if (!p) return;
    p.m.material = mat(0xc9b58a);
    p.m.position.set(x + (Math.random() - 0.5), y + 0.2, z + (Math.random() - 0.5));
    p.m.scale.setScalar(1.5 + Math.random());
    p.v.set((Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2);
    p.life = p.max = 0.6;
    p.grav = 0;
    p.m.visible = true;
  }

  function update(dt) {
    for (const p of pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.v.y -= p.grav * dt;
      p.m.position.addScaledVector(p.v, dt);
      p.m.scale.multiplyScalar(1 - dt * 1.2);
      p.m.rotation.x += dt * 5;
      if (p.life <= 0) p.m.visible = false;
    }
  }

  return { burst, dust, update };
})();
