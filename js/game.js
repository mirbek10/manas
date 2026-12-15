// =====================================================================
//  game.js — состояние партии, очки, комбо, события и игровой цикл
//  Состояния: menu → play ⇄ (quiz | paused) → over
// =====================================================================
G.Game = (() => {
  const { renderer, scene, camera } = G.World;
  const Player = G.Player, HUD = G.HUD, Screens = G.Screens, Audio = G.Audio;
  const CAMP_R = 13;

  const g = {
    state: 'menu', score: 0, combo: 1, comboT: 0, streak: 0, time: 0,
    inCamp: false, difficulty: G.CONFIG.difficulty.normal, diffKey: 'normal',
    campTick: 0, sawNight: false, warnedArrows: false,
    stats: null, newAch: [],
  };

  function freshStats() {
    return { wolves: 0, targets: 0, bullseyes: 0, correct: 0, questions: 0, time: 0, hurdles: 0 };
  }

  // ---------- Запуск / перезапуск ----------
  function start(diffKey) {
    g.diffKey = diffKey || G.Storage.get('difficulty') || 'normal';
    g.difficulty = G.CONFIG.difficulty[g.diffKey];
    G.Wolves.setDifficulty(g.difficulty);
    Object.assign(g, { score: 0, combo: 1, comboT: 0, streak: 0, time: 0, inCamp: false, sawNight: false, warnedArrows: false, newAch: [] });
    g.stats = freshStats();
    G.Sky.reset();
    G.Input.reset();
    Player.reset();
    G.Quests.reset();
    G.Animals.reset();
    G.Village.reset();
    G.Arrows.clear();
    G.Wolves.clear();
    G.Targets.reset();
    G.Relics.spawnAll();
    G.Pickups.spawnAll();
    Screens.close();
    HUD.show(true);
    g.state = 'play';
    toast('Найди все реликвии — их ' + G.Relics.total + '. Стрелка вверху укажет путь.', 'gold');
  }

  function toMenu() {
    g.state = 'menu';
    HUD.show(false);
    G.Wolves.clear();
    G.Arrows.clear();
    Screens.menu({ onStart: start });
  }

  function pause() {
    if (g.state !== 'play') return;
    g.state = 'paused';
    G.Input.reset();
    Screens.pause({
      onResume: () => { g.state = 'play'; },
      onRestart: () => start(g.diffKey),
      onMenu: toMenu,
    });
  }

  function finish(won) {
    g.state = 'over';
    G.Input.reset();
    g.stats.time = g.time;
    if (won) {
      unlock('win');
      if (g.stats.correct === g.stats.questions) unlock('scholar');
      if (g.diffKey === 'hard') unlock('batyr');
      addScore(Math.max(0, Math.round(300 - g.time / 2)), null); // бонус за скорость
      Audio.play('win');
    } else Audio.play('lose');
    const record = G.Storage.submitScore(g.score, won);
    setTimeout(() => {
      HUD.show(false);
      Screens.end({
        won, score: g.score, stats: g.stats, record, newAch: g.newAch,
        onRestart: () => start(g.diffKey), onMenu: toMenu,
      });
    }, won ? 300 : 1200);
  }

  // ---------- Очки и достижения ----------
  function addScore(pts, pos, bad = false) {
    g.score = Math.max(0, g.score + pts);
    if (pos) HUD.floater((pts > 0 ? '+' : '') + pts, pos, bad);
  }

  function bumpCombo() {
    if (g.comboT > 0) g.combo = Math.min(5, g.combo + 1);
    g.comboT = 3.5;
  }

  function unlock(id) {
    if (G.Storage.unlockAch(id)) {
      g.newAch.push(id);
      const a = Screens.ACHIEVEMENTS.find(x => x.id === id);
      toast(`${a.ic} Достижение: ${a.name}`, 'gold');
    }
  }

  function toast(t, k) { HUD.toast(t, k); }

  // ---------- Жители и задания ----------
  function openDialog(person) {
    g.state = 'dialog';
    G.Input.reset();
    HUD.setTalk(null);
    Audio.play('talk');
    Screens.dialog(person.name, G.Quests.talk(person), () => { g.state = 'play'; });
  }

  function onQuestDone(q, person, all) {
    addScore(q.points, null);
    Audio.play('correct');
    toast(`✅ Задание выполнено: ${q.title} (+${q.points})`, 'gold');
    if (q.id === 'sheep') unlock('shepherd');
    if (all) unlock('friend');
  }

  function onSheepHome(pos) {
    Audio.play('sheep');
    addScore(15, pos);
    G.Quests.progress('sheep');
  }

  function onHurdle() {
    g.stats.hurdles++;
    bumpCombo();
    const s = Player.s;
    addScore(5 * g.combo, new THREE.Vector3(s.x, s.y + 4.5, s.z));
    G.Quests.progress('hurdles');
    if (g.stats.hurdles === 10) unlock('jumper');
  }

  // ---------- События из сущностей ----------
  function onTargetHit(ring, moving, pos) {
    bumpCombo();
    g.stats.targets++;
    G.Quests.progress('targets');
    let pts = [10, 20, 30][ring - 1];
    if (moving) pts = Math.round(pts * 1.5);
    if (ring === 3) {
      g.stats.bullseyes++;
      Audio.play('bullseye');
      G.Particles.burst(pos, 0xf1c40f, 16, 7);
      if (g.stats.bullseyes === 10) unlock('sniper');
    } else {
      Audio.play('hit');
      G.Particles.burst(pos, 0xffffff, 8, 4);
    }
    addScore(pts * g.combo, pos);
  }

  function onWolfHit(w, killed, pos) {
    G.Particles.burst(pos, 0x9a9590, killed ? 18 : 8, killed ? 7 : 4);
    if (!killed) { Audio.play('wolfHit'); return; }
    Audio.play('wolfDie');
    bumpCombo();
    g.stats.wolves++;
    G.Quests.progress('wolves');
    addScore((w.leader ? 100 : 25) * g.combo, pos);
    if (w.leader) { unlock('leader'); toast('👑 Вожак стаи повержен!', 'gold'); }
    if (g.stats.wolves === 10) unlock('hunter');
  }

  function onPlayerBitten(dmg) {
    if (g.state !== 'play') return;
    if (!Player.damage(dmg)) return;
    Audio.play('hurt');
    HUD.damageFlash();
    g.combo = 1;
    if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(80);
    if (Player.s.hp <= 0) finish(false);
  }

  // ---------- Реликвия → викторина ----------
  function openRelic(r) {
    G.Relics.take(r);
    Audio.play('relic');
    G.Particles.burst(new THREE.Vector3(r.x, Player.s.y + 2.5, r.z), 0xffd84a, 30, 9, { life: 1.2 });
    if (G.Relics.collected === 1) unlock('first');
    g.state = 'quiz';
    G.Input.reset();
    Screens.quiz(r, {
      index: G.Relics.collected,
      total: G.Relics.total,
      onAnswer(ok, speedBonus) {
        g.stats.questions++;
        if (!ok) { g.streak = 0; Audio.play('wrong'); return {}; }
        g.stats.correct++;
        g.streak++;
        const pts = 20 + speedBonus + (g.streak - 1) * 5;
        g.score += pts;
        Player.heal(15);
        Audio.play('correct');
        return { text: `Верно! +${pts} очков` + (g.streak > 1 ? ` (серия ×${g.streak})` : '') + ' и +15 ❤' };
      },
      onClose() {
        if (G.Relics.collected === G.Relics.total) finish(true);
        else g.state = 'play';
      },
    });
  }

  // ---------- Кадр игры ----------
  function update(dt, t) {
    const inp = G.Input.poll();
    const s = Player.s;
    g.time += dt;

    Player.update(dt, inp);
    if (G.Village.checkHurdle(s)) onHurdle();

    // Жители и скот
    G.Animals.update(dt, s);
    G.People.update(dt, s);
    const person = G.People.near(s.x, s.z);
    HUD.setTalk(person && person.name);
    if (person && inp.interact) { openDialog(person); return; }

    // Выстрел
    if (inp.shoot) {
      const res = G.Arrows.shoot(Player, g.difficulty.aim + 0.15);
      if (res === 'empty' && !g.warnedArrows) {
        g.warnedArrows = true;
        toast('Колчан пуст! Подбери стрелы или заедь на стоянку 🏕', 'bad');
      }
    }
    if (s.arrows > 0) g.warnedArrows = false;

    // Стоянка у юрты
    const wasInCamp = g.inCamp;
    g.inCamp = G.Village.contains(s.x, s.z) || G.Terrain.camps.some(c => Math.hypot(c.x - s.x, c.z - s.z) < CAMP_R);
    if (g.inCamp) {
      if (!wasInCamp && (s.hp < G.CONFIG.player.maxHp || s.arrows < s.maxArrows)) {
        toast('🏕 Стоянка: отдых и новые стрелы', 'gold'); Audio.play('heal');
      }
      Player.heal(10 * dt);
      g.campTick -= dt;
      if (g.campTick <= 0 && s.arrows < s.maxArrows) { s.arrows++; g.campTick = 0.35; }
    }

    // Предметы
    for (const type of G.Pickups.update(dt, t, s.x, s.z)) {
      const pos = new THREE.Vector3(s.x, s.y + 3, s.z);
      if (type === 'arrows') {
        s.arrows = Math.min(s.maxArrows + 10, s.arrows + 8);
        HUD.floater('+8 🏹', pos); Audio.play('pickup');
      } else {
        Player.heal(35); s.stamina = s.maxStamina;
        HUD.floater('+35 ❤', pos); Audio.play('heal');
      }
    }

    G.Arrows.update(dt);
    G.Targets.update(dt, t, s.x, s.z);
    G.Wolves.update(dt, Player);
    if (g.state !== 'play') return; // игрок мог погибнуть от укуса

    const relic = G.Relics.update(dt, t, s.x, s.z);
    if (relic) { openRelic(relic); return; }

    // Комбо гаснет со временем
    g.comboT -= dt;
    if (g.comboT <= 0) g.combo = 1;

    // Ночь пережита
    if (G.Sky.isNight) g.sawNight = true;
    else if (g.sawNight) {
      g.sawNight = false;
      unlock('night');
      addScore(50, null);
      toast('🌅 Рассвет! Ночь пережита: +50', 'gold');
    }

    // Пыль из-под копыт на галопе
    if (inp.gallop && Math.abs(s.speed) > 16 && Math.random() < 0.6) G.Particles.dust(s.x, s.y, s.z);
  }

  // ---------- Главный цикл ----------
  const clock = new THREE.Clock();
  let menuAngle = 0;

  function loop() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const s = Player.s;

    if (g.state === 'play') {
      update(dt, t);
      Player.updateCamera(dt);
    } else if (g.state === 'menu') {
      // Облёт стоянки на фоне меню
      menuAngle += dt * 0.08;
      camera.position.set(Math.sin(menuAngle) * 45, 18, Math.cos(menuAngle) * 45);
      camera.lookAt(0, 3, 0);
      G.Targets.update(dt, t, camera.position.x, camera.position.z);
      G.Relics.update(dt, t, 9999, 9999);
      G.Animals.update(dt, null);
      G.People.update(dt, null);
    }

    if (g.state !== 'paused') {
      G.Sky.update(g.state === 'play' ? dt : 0, s.x, s.y, s.z);
      G.Terrain.update(t);
      G.Particles.update(dt);
    }
    if (g.state === 'play' || g.state === 'quiz' || g.state === 'dialog') HUD.update(g);
    renderer.render(scene, camera);
  }

  // Пауза при сворачивании (телефон)
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  G.Input.onPause(() => {
    if (g.state === 'play') pause();
    else if (g.state === 'paused') { Screens.close(); g.state = 'play'; }
  });
  document.getElementById('pauseBtn').addEventListener('click', pause);

  return {
    get inCamp() { return g.inCamp; },
    get state() { return g.state; },
    toast, onTargetHit, onWolfHit, onPlayerBitten, onQuestDone, onSheepHome,
    run() {
      Player.reset();
      G.Animals.reset();
      toMenu();
      renderer.setAnimationLoop(loop);
    },
  };
})();
