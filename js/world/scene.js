// =====================================================================
//  scene.js — рендерер, сцена, камера, свет
// =====================================================================
G.World = (() => {
  const Q = G.CONFIG.quality;

  const renderer = new THREE.WebGLRenderer({ antialias: !G.isMobile, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, Q.pixelRatio));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = Q.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('game').appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfe3ff);
  scene.fog = new THREE.Fog(0xbfe3ff, 110, 420);

  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 1000);
  camera.position.set(0, 10, 60);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x6b8e3d, 0.75);
  const sun = new THREE.DirectionalLight(0xfff1d6, 0.95);
  sun.castShadow = Q.shadows;
  sun.shadow.mapSize.set(Q.shadowMap, Q.shadowMap);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, far: 400 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0008;
  scene.add(hemi, sun, sun.target);

  function resize() {
    camera.aspect = innerWidth / innerHeight;
    // В портретной ориентации немного шире угол обзора
    camera.fov = camera.aspect < 1 ? 75 : 62;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 200));
  resize();

  return { renderer, scene, camera, hemi, sun };
})();
