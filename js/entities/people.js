// =====================================================================
//  people.js — жители: модели, прогулки, реплики и значки над головой
// =====================================================================
G.People = (() => {
  const { scene } = G.World;
  const U = G.U;
  const M = c => new THREE.MeshLambertMaterial({ color: c });
  const skin = M(0xe0b08a), white = M(0xf4efe2), fur = M(0x4a3020), dark = M(0x2d1d12), red = M(0xc0392b);

  // id, имя, место, радиус прогулки, цвет одежды, головной убор, реплики
  const DATA = [
    { id: 'bakyt', name: 'Бакыт ата', x: 4, z: -11, r: 2, color: 0x4a4a6a, hat: 'kalpak',
      lines: ['Юрта стоит крепко, когда крепок тундук. Так и аил держится друг на друге.', 'Ночью держись ближе к огню, балам: волки боятся костра.'] },
    { id: 'aijan', name: 'Айжан апа', x: 14, z: 10, r: 2, color: 0x8a2f5a, hat: 'elechek',
      lines: ['Заходи на чай, боорсоки ещё горячие!', 'Овцы — богатство семьи. За каждой нужен глаз.'] },
    { id: 'erlan', name: 'Эрлан мерген', x: -12, z: 14, r: 3, color: 0x3f6b45, hat: 'tebetey',
      lines: ['Мерген — значит меткий стрелок. На скаку стрелять труднее: сбавь ход перед выстрелом.'] },
    { id: 'altynai', name: 'Алтынай', x: -9, z: 33, r: 4, color: 0xd9822b, hat: 'cap', kid: true,
      lines: ['Смотри, как я бегаю! А твой конь умеет прыгать?', 'Прыгай перед самым барьером и не сбавляй ход!'] },
    { id: 'nurbek', name: 'Нурбек уста', x: -12, z: -3, r: 2, color: 0x7a3b22, hat: 'tebetey',
      lines: ['Комуз делают из цельного куска дерева, часто из урюка.', 'Хорошая вещь не любит спешки.'] },
    { id: 'jamilya', name: 'Жамиля апа', x: -113, z: 84, r: 2, color: 0x2f5d8a, hat: 'elechek',
      lines: ['Добро пожаловать, путник. Отдохни у нашего костра.'] },
    { id: 'marat', name: 'Марат чабан', x: 128, z: -55, r: 6, color: 0x5a5a3a, hat: 'kalpak',
      lines: ['Вожак стаи приходит по ночам. Он крупнее и темнее остальных.', 'В степи лежат чаши кымыза: они вернут тебе силы.'] },
    { id: 'asel', name: 'Асель эже', x: 37, z: 180, r: 4, color: 0x6a3f7a, hat: 'elechek',
      lines: ['Войлок для юрты и ширдака валяют всем аилом.', 'Золотые столбы света видно издалека — там лежат реликвии.'] },
    { id: 'aibek', name: 'Айбек', x: 6, z: 18, r: 10, color: 0x2a7f7a, hat: 'cap', kid: true,
      lines: ['Я тоже буду батыром, как Манас!'] },
  ];

  function makeModel(p) {
    const g = new THREE.Group();
    const coat = M(p.color);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.65, 1.5, 8), coat);
    body.position.y = 1.55;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 8), red);
    belt.position.y = 1.4;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), skin);
    head.position.y = 2.6;
    g.add(body, belt, head);

    let hat;
    if (p.hat === 'kalpak') {
      hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.8, 4), white);
      hat.position.y = 3.15; hat.rotation.y = Math.PI / 4;
    } else if (p.hat === 'elechek') {
      hat = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.55, 12), white);
      hat.position.y = 2.98;
    } else if (p.hat === 'tebetey') {
      hat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.46, 0.45, 10), fur);
      hat.position.y = 2.95;
    } else {
      hat = new THREE.Mesh(new THREE.SphereGeometry(0.37, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), red);
      hat.position.y = 2.7;
    }
    g.add(hat);

    const legs = [];
    for (const x of [-0.22, 0.22]) {
      const pv = new THREE.Group();
      pv.position.set(x, 0.85, 0);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.24), dark);
      l.position.y = -0.42;
      pv.add(l);
      g.add(pv);
      legs.push(pv);
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    if (p.kid) g.scale.setScalar(0.68);
    scene.add(g);
    return { g, legs };
  }

  // Значки «!» и «?» над головой
  function markerTexture(ch, color) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = color; x.beginPath(); x.arc(32, 32, 28, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#2b2118'; x.font = 'bold 44px system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 32, 35);
    return new THREE.CanvasTexture(c);
  }
  const MARKS = {
    '!': new THREE.SpriteMaterial({ map: markerTexture('!', '#ffd23a') }),
    '?': new THREE.SpriteMaterial({ map: markerTexture('?', '#8dffa0') }),
  };

  const list = DATA.map(p => {
    const mdl = makeModel(p);
    const mark = new THREE.Sprite(MARKS['!']);
    mark.scale.setScalar(1.4);
    mark.position.y = 4.4;
    mark.visible = false;
    mdl.g.add(mark);
    return { ...p, ...mdl, mark, px: p.x, pz: p.z, tx: p.x, tz: p.z, wait: U.rand(0, 3), step: 0, heading: 0, line: 0 };
  });

  function update(dt, player) {
    for (const p of list) {
      const d = player ? Math.hypot(player.x - p.px, player.z - p.pz) : 999;
      let moving = false;
      if (d < 9) { // повернуться к всаднику и подождать
        p.heading += U.angleDiff(p.heading, Math.atan2(player.x - p.px, player.z - p.pz)) * Math.min(1, dt * 6);
      } else {
        const left = Math.hypot(p.tx - p.px, p.tz - p.pz);
        if (left < 0.3) {
          p.wait -= dt;
          if (p.wait <= 0) {
            p.wait = U.rand(1.5, 5);
            p.tx = p.x + U.rand(-p.r, p.r);
            p.tz = p.z + U.rand(-p.r, p.r);
          }
        } else {
          const v = p.kid ? 3 : 1.3;
          p.heading = Math.atan2(p.tx - p.px, p.tz - p.pz);
          p.px += Math.sin(p.heading) * Math.min(left, v * dt);
          p.pz += Math.cos(p.heading) * Math.min(left, v * dt);
          p.step += v * dt * 4;
          moving = true;
        }
      }
      p.legs[0].rotation.x = moving ? Math.sin(p.step) * 0.6 : 0;
      p.legs[1].rotation.x = -p.legs[0].rotation.x;
      p.g.position.set(p.px, U.groundY(p.px, p.pz), p.pz);
      p.g.rotation.y = p.heading;

      const m = G.Quests.marker(p.id);
      p.mark.visible = !!m;
      if (m) p.mark.material = MARKS[m];
    }
  }

  return {
    list, update,
    near(x, z, r = 6) { return list.find(p => Math.hypot(p.px - x, p.pz - z) < r) || null; },
    get: id => list.find(p => p.id === id),
  };
})();
