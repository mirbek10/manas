// =====================================================================
//  player.js — состояние всадника: движение, выносливость, здоровье, камера
// =====================================================================
G.Player = (() => {
  const { camera } = G.World;
  const U = G.U, P = G.CONFIG.player, W = G.CONFIG.world;
  const model = G.Rider.create();

  const s = {
    x: 0, z: 0, y: 0, heading: Math.PI, speed: 0, dist: 0,
    hp: P.maxHp, stamina: P.maxStamina, tired: false,
    arrows: P.maxArrows, fireCd: 0, invuln: 0, hoofT: 0,
    jy: 0, vy: 0, maxArrows: P.maxArrows, maxStamina: P.maxStamina,
  };
  let camYaw = Math.PI;
  const camPos = new THREE.Vector3();

  function reset() {
    Object.assign(s, {
      x: 0, z: 30, heading: Math.PI, speed: 0, dist: 0,
      hp: P.maxHp, stamina: P.maxStamina, tired: false,
      arrows: P.maxArrows, fireCd: 0, invuln: 0,
      jy: 0, vy: 0, maxArrows: P.maxArrows, maxStamina: P.maxStamina,
    });
    camYaw = s.heading;
    s.y = U.groundY(s.x, s.z);
    camPos.set(s.x - Math.sin(camYaw) * 12, s.y + 6, s.z - Math.cos(camYaw) * 12);
    camera.position.copy(camPos);
  }

  function update(dt, inp) {
    // --- Управление ---
    let throttle = inp.throttle;
    let turn = inp.turn;
    if (inp.stick.active) {
      // Джойстик: направление относительно камеры
      const mag = Math.min(1, Math.hypot(inp.stick.x, inp.stick.y));
      const target = camYaw + Math.atan2(-inp.stick.x, inp.stick.y);
      const diff = U.angleDiff(s.heading, target);
      turn = U.clamp(diff * 2.5, -1, 1);
      throttle = mag * (Math.abs(diff) > 2.2 ? 0.4 : 1); // разворот — медленнее
    }

    // --- Галоп и выносливость ---
    const wantsGallop = inp.gallop && throttle > 0 && !s.tired;
    if (wantsGallop) {
      s.stamina -= P.staminaDrain * dt;
      if (s.stamina <= 0) { s.stamina = 0; s.tired = true; }
    } else {
      s.stamina = Math.min(s.maxStamina, s.stamina + P.staminaRegen * dt);
      if (s.tired && s.stamina > 30) s.tired = false;
    }
    const mul = wantsGallop ? P.gallopMul : 1;

    s.heading += turn * P.turnSpeed * dt * (wantsGallop ? 0.8 : 1);
    s.speed += (throttle * P.speed * mul - s.speed) * Math.min(1, dt * 4);
    s.x += Math.sin(s.heading) * s.speed * dt;
    s.z += Math.cos(s.heading) * s.speed * dt;

    // --- Прыжок ---
    if (inp.jump && s.jy === 0 && s.stamina >= P.jumpCost) {
      s.vy = P.jumpSpeed;
      s.stamina -= P.jumpCost;
      G.Audio.play('jump');
    }
    if (s.vy !== 0 || s.jy > 0) {
      s.vy -= P.gravity * dt;
      s.jy += s.vy * dt;
      if (s.jy <= 0) {
        s.jy = 0; s.vy = 0;
        G.Audio.play('hoof');
        for (let i = 0; i < 8; i++) G.Particles.dust(s.x, G.U.groundY(s.x, s.z), s.z);
      }
    }

    // Граница мира — круглая
    const r = Math.hypot(s.x, s.z);
    if (r > W.limit) { s.x *= W.limit / r; s.z *= W.limit / r; }
    G.Terrain.collide(s, 1.4, s.jy);

    s.y = U.groundY(s.x, s.z);
    s.dist += Math.abs(s.speed) * dt;
    s.fireCd = Math.max(0, s.fireCd - dt);
    s.invuln = Math.max(0, s.invuln - dt);

    // Стук копыт
    if (Math.abs(s.speed) > 2 && s.jy === 0) {
      s.hoofT -= dt * Math.abs(s.speed) * 0.25;
      if (s.hoofT <= 0) { s.hoofT = 1; G.Audio.play('hoof'); }
    }

    // --- Модель ---
    model.group.position.set(s.x, s.y + s.jy, s.z);
    model.group.rotation.y = s.heading;
    model.animate(s.dist, s.speed, dt, s.jy, s.vy);
  }

  function updateCamera(dt) {
    camYaw += U.angleDiff(camYaw, s.heading) * (1 - Math.exp(-dt * 3));
    const sx = Math.sin(camYaw), sz = Math.cos(camYaw);
    const back = camera.aspect < 1 ? 15 : 12;
    const ideal = new THREE.Vector3(s.x - sx * back, s.y + 6.5, s.z - sz * back);
    // Не опускать камеру под землю
    ideal.y = Math.max(ideal.y, U.groundY(ideal.x, ideal.z) + 2);
    camPos.lerp(ideal, 1 - Math.exp(-dt * 6));
    camera.position.copy(camPos);
    camera.lookAt(s.x + sx * 3, s.y + 2.6, s.z + sz * 3);
  }

  function damage(n) {
    if (s.invuln > 0) return false;
    s.hp = Math.max(0, s.hp - n);
    s.invuln = 0.8;
    model.hurt();
    return true;
  }

  return {
    s, model, reset, update, updateCamera, damage,
    heal(n) { s.hp = Math.min(P.maxHp, s.hp + n); },
    get forward() { return new THREE.Vector3(Math.sin(s.heading), 0, Math.cos(s.heading)); },
    get camYaw() { return camYaw; },
  };
})();
