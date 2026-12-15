// =====================================================================
//  rider.js — 3D-модель коня и всадника (только внешний вид + анимация)
// =====================================================================
G.Rider = (() => {
  const { scene } = G.World;

  function create() {
    const g = new THREE.Group();
    const M = c => new THREE.MeshLambertMaterial({ color: c });
    const coat = M(0x7a4a2a), dark = M(0x2d1d12), robe = M(0x2a6f97),
          skin = M(0xe0b08a), felt = M(0xf4efe2), red = M(0xa23b1c), saddle = M(0x8a3b12);

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 3.2), coat);
    body.position.y = 1.9;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.3, 0.7), coat);
    neck.position.set(0, 2.65, 1.6);
    neck.rotation.x = -0.6;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 1.1), coat);
    head.position.set(0, 3.15, 2.3);
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, 0.5), dark);
    mane.position.set(0, 2.95, 1.35);
    mane.rotation.x = -0.6;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.3, 6), dark);
    tail.position.set(0, 1.9, -1.9);
    tail.rotation.x = Math.PI * 0.7;
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.15, 1.4), saddle);
    blanket.position.set(0, 2.5, -0.1);
    g.add(body, neck, head, mane, tail, blanket);

    // Ноги с «коленом» в точке крепления
    const legs = [];
    for (const [x, z] of [[-0.5, 1.15], [0.5, 1.15], [-0.5, -1.15], [0.5, -1.15]]) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 1.45, z);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.45, 0.3), dark);
      leg.position.y = -0.72;
      pivot.add(leg);
      g.add(pivot);
      legs.push(pivot);
    }

    // Всадник в ак калпаке
    const rider = new THREE.Group();
    rider.position.y = 2.5;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 1.4, 8), robe);
    torso.position.y = 0.7;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.15, 8), red);
    belt.position.y = 0.4;
    const rhead = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), skin);
    rhead.position.y = 1.55;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.75, 4), felt);
    hat.position.y = 2.05;
    hat.rotation.y = Math.PI / 4;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 8), dark);
    brim.position.y = 1.72;
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 6, 16, Math.PI), dark);
    bow.position.set(0.85, 1.0, 0.3);
    bow.rotation.y = Math.PI / 2;
    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 1, 6), saddle);
    quiver.position.set(-0.35, 1.0, -0.45);
    quiver.rotation.x = 0.4;
    rider.add(torso, belt, rhead, hat, brim, bow, quiver);
    g.add(rider);

    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.rotation.order = 'YXZ';
    scene.add(g);

    let hurtT = 0;
    const baseColor = coat.color.clone();

    return {
      group: g, rider, bow,
      /** t — пройденный путь, speed — текущая скорость */
      animate(t, speed, dt, air = 0, vy = 0) {
        const amp = Math.min(0.75, Math.abs(speed) * 0.045);
        const ph = t * 1.05;
        const s = Math.sin(ph) * amp;
        legs[0].rotation.x = s;  legs[3].rotation.x = s;
        legs[1].rotation.x = -s; legs[2].rotation.x = -s;
        rider.position.y = 2.5 + Math.abs(Math.sin(ph)) * 0.08 * Math.min(1, Math.abs(speed) / 10);
        body.rotation.x = Math.sin(ph * 2) * amp * 0.05;
        tail.rotation.x = Math.PI * 0.7 - Math.min(0.5, Math.abs(speed) * 0.025);
        // В прыжке ноги поджаты, корпус наклоняется
        if (air > 0) {
          legs[0].rotation.x = legs[1].rotation.x = -1;
          legs[2].rotation.x = legs[3].rotation.x = 1;
        }
        g.rotation.x = air > 0 ? -vy * 0.028 : 0;
        // Мигание при уроне
        if (hurtT > 0) {
          hurtT -= dt;
          coat.color.copy(baseColor).lerp(new THREE.Color(0xff3030), Math.sin(hurtT * 30) > 0 ? 0.7 : 0);
          if (hurtT <= 0) coat.color.copy(baseColor);
        }
      },
      hurt() { hurtT = 0.5; },
      /** Рывок лука при выстреле */
      recoil() { bow.position.z = 0.1; setTimeout(() => { bow.position.z = 0.3; }, 90); },
    };
  }

  return { create };
})();
