// =====================================================================
//  quests.js — задания жителей. Состояния: new → active → ready → done
// =====================================================================
G.Quests = (() => {
  const DEFS = [
    { id: 'wolves', giver: 'bakyt', title: 'Защити аил', goal: 3, points: 150,
      intro: 'Волки кружат вокруг аила и пугают скот. Отгони трёх, балам, и возвращайся.',
      thanks: 'Ты храбрый всадник! Теперь аил может спать спокойно. Здоровье восстановлено.',
      reward: s => { s.hp = G.CONFIG.player.maxHp; } },
    { id: 'sheep', giver: 'aijan', title: 'Отбившиеся овцы', goal: 4, points: 200,
      intro: 'Четыре мои овцы убежали в степь. Найди их (голубые точки на карте), подъезжай близко и веди в загон.',
      thanks: 'Все дома! Держи горячих боорсоков: сил станет больше.',
      reward: s => { s.hp = G.CONFIG.player.maxHp; s.maxStamina += 20; },
      start: () => G.Animals.spawnLost(4) },
    { id: 'targets', giver: 'erlan', title: 'Меткий стрелок', goal: 5, points: 120,
      intro: 'Покажи, что ты мерген: попади в мишени пять раз.',
      thanks: 'Хорошая рука! Возьми мой большой колчан: в него входит на 10 стрел больше.',
      reward: s => { s.maxArrows += 10; s.arrows = s.maxArrows; } },
    { id: 'hurdles', giver: 'altynai', title: 'Скачки с барьерами', goal: 5, points: 100,
      intro: 'Впереди аила стоят красные барьеры. Перепрыгни их пять раз! Прыжок — Пробел или кнопка ⤴.',
      thanks: 'Ура, твой конь прыгает лучше всех! Теперь он выносливее.',
      reward: s => { s.maxStamina += 30; s.stamina = s.maxStamina; } },
    { id: 'delivery', giver: 'nurbek', to: 'jamilya', title: 'Комуз для соседей', goal: 1, points: 150,
      intro: 'Я сделал комуз для Жамили апа из соседнего аила. Отвезёшь? Её юрта далеко, ищи фиолетовую точку «?» на карте.',
      thanks: 'Какой красивый комуз! Передай мастеру мою благодарность, а это тебе на дорогу.',
      reward: s => { s.arrows = s.maxArrows; s.hp = G.CONFIG.player.maxHp; } },
  ];
  let state = {};

  function reset() {
    state = {};
    DEFS.forEach(q => { state[q.id] = { status: 'new', n: 0 }; });
  }
  reset();

  function complete(q, person) {
    state[q.id].status = 'done';
    q.reward(G.Player.s);
    G.Game.onQuestDone(q, person, DEFS.every(d => state[d.id].status === 'done'));
  }

  /** Разговор с жителем → что показать в окне */
  function talk(person) {
    const bye = { label: 'До встречи', main: true };

    const incoming = DEFS.find(q => q.to === person.id && state[q.id].status === 'active');
    if (incoming) {
      complete(incoming, person);
      return { text: `${incoming.thanks}\n+${incoming.points} очков`, actions: [bye] };
    }

    const q = DEFS.find(d => d.giver === person.id);
    const st = q && state[q.id];
    if (q && st.status === 'new') {
      return {
        text: q.intro,
        actions: [
          { label: 'Берусь!', main: true, fn: () => {
            st.status = 'active';
            if (q.start) q.start();
            G.Game.toast('Новое задание: ' + q.title, 'gold');
          } },
          { label: 'Позже' },
        ],
      };
    }
    if (q && st.status === 'ready') {
      complete(q, person);
      return { text: `${q.thanks}\n+${q.points} очков`, actions: [bye] };
    }
    if (q && st.status === 'active') {
      return { text: q.to ? 'Жамиля апа ждёт комуз. Поезжай, не задерживайся.' : `Дело ещё не закончено: ${st.n} из ${q.goal}.`, actions: [bye] };
    }
    const text = person.lines[person.line++ % person.lines.length];
    return { text, actions: [bye] };
  }

  /** Событие в мире продвигает активное задание */
  function progress(id, n = 1) {
    const st = state[id], q = DEFS.find(d => d.id === id);
    if (!st || st.status !== 'active') return;
    st.n = Math.min(q.goal, st.n + n);
    if (st.n >= q.goal) {
      st.status = 'ready';
      G.Game.toast(`✔ «${q.title}» выполнено — вернись за наградой (${G.People.get(q.giver).name})`, 'gold');
    }
  }

  /** Значок над жителем: '!' есть задание, '?' тебя ждут */
  function marker(personId) {
    for (const q of DEFS) {
      const s = state[q.id].status;
      if (q.to === personId && s === 'active') return '?';
      if (q.giver === personId && s === 'ready') return '?';
      if (q.giver === personId && s === 'new') return '!';
    }
    return '';
  }

  return {
    reset, talk, progress, marker,
    tracker: () => DEFS.filter(q => state[q.id].status === 'active' || state[q.id].status === 'ready').map(q => {
      const st = state[q.id], ready = st.status === 'ready';
      return { ready, text: ready ? `✔ ${q.title}: вернись` : q.to ? `• ${q.title}` : `• ${q.title} ${st.n}/${q.goal}` };
    }),
    get done() { return DEFS.filter(q => state[q.id].status === 'done').length; },
    get total() { return DEFS.length; },
  };
})();
