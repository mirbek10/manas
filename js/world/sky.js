// =====================================================================
//  sky.js — смена дня и ночи: цвет неба, солнце, звёзды
//  phase: 0 — полночь, 0.25 — рассвет, 0.5 — полдень, 0.75 — закат
// =====================================================================
G.Sky = (() => {
  const { scene, sun, hemi } = G.World;
  const DAY = new THREE.Color(0xbfe3ff), DUSK = new THREE.Color(0xf0a36e), NIGHT = new THREE.Color(0x0c1530);
  const sky = new THREE.Color();
  const START = 0.3;
  let phase = START;

  // Звёзды
  const N = 600, arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, h = 0.08 + Math.random() * 0.9;
    const r = 480;
    arr[i * 3] = Math.cos(a) * Math.sqrt(1 - h * h) * r;
    arr[i * 3 + 1] = h * r;
    arr[i * 3 + 2] = Math.sin(a) * Math.sqrt(1 - h * h) * r;
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false });
  const stars = new THREE.Points(sg, starMat);
  scene.add(stars);

  // Луна
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf3f0dc, fog: false }));
  scene.add(moon);

  /** Высота солнца: -1..1 */
  const elevation = () => Math.sin((phase - 0.25) * Math.PI * 2);

  function update(dt, px, py, pz) {
    phase = (phase + dt / G.CONFIG.dayLength) % 1;
    const el = elevation();
    const day = THREE.MathUtils.smoothstep(el, -0.15, 0.25);   // 0 ночь → 1 день
    const dusk = Math.max(0, 1 - Math.abs(el) / 0.3);         // пик на горизонте

    sky.copy(NIGHT).lerp(DAY, day).lerp(DUSK, dusk * 0.55);
    scene.background.copy(sky);
    scene.fog.color.copy(sky);

    sun.intensity = 0.3 + day * 0.65;
    sun.color.setHSL(day > 0.3 ? 0.1 : 0.6, 0.5, 0.65 + day * 0.25); // ночью — холодный лунный свет
    hemi.intensity = 0.45 + day * 0.35;
    hemi.color.setHSL(0.6, 0.4, 0.6 + day * 0.35);

    const ang = (phase - 0.25) * Math.PI * 2;
    // Ночью свет идёт «от луны» — направление то же, но с другой стороны
    const lightAng = el > 0 ? ang : ang + Math.PI;
    sun.position.set(px + Math.cos(lightAng) * 110, py + Math.abs(Math.sin(lightAng)) * 110 + 25, pz + 40);
    sun.target.position.set(px, py, pz);

    starMat.opacity = 1 - day;
    stars.position.set(px, 0, pz);
    moon.position.set(px - Math.cos(ang) * 400, Math.max(-50, -Math.sin(ang) * 300), pz - 120);
    moon.visible = el < 0.1;
  }

  return {
    update,
    reset() { phase = START; },
    get isNight() { return elevation() < -0.05; },
    get phase() { return phase; },
    /** Время суток «ЧЧ:ММ» */
    clock() {
      const m = Math.floor(phase * 24 * 60);
      return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    },
  };
})();
