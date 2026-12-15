// =====================================================================
//  screens.js — меню, викторина, пауза, правила, достижения, финал
// =====================================================================
G.Screens = (() => {
  const U = G.U, el = U.el;
  const panel = document.getElementById('panel');
  const card = document.getElementById('card');
  let quizTimer = null;

  const ACHIEVEMENTS = [
    { id: 'first',   ic: '💎', name: 'Первая находка', desc: 'Найти первую реликвию' },
    { id: 'win',     ic: '🏆', name: 'Путь Манаса',    desc: 'Собрать все реликвии' },
    { id: 'scholar', ic: '📜', name: 'Знаток эпоса',   desc: 'Ответить верно на все вопросы за игру' },
    { id: 'sniper',  ic: '🎯', name: 'Мерген',         desc: '10 попаданий в яблочко за игру' },
    { id: 'hunter',  ic: '🐺', name: 'Охотник',        desc: 'Победить 10 волков за игру' },
    { id: 'leader',  ic: '👑', name: 'Гроза стаи',     desc: 'Победить вожака стаи' },
    { id: 'night',   ic: '🌙', name: 'Ночной дозор',   desc: 'Пережить ночь в степи' },
    { id: 'batyr',   ic: '⚔', name: 'Батыр',          desc: 'Пройти игру на уровне «Батыр»' },
    { id: 'shepherd', ic: '🐑', name: 'Чабан',         desc: 'Вернуть отбившихся овец' },
    { id: 'jumper',  ic: '🏇', name: 'Крылатый конь',  desc: 'Перепрыгнуть 10 барьеров за игру' },
    { id: 'friend',  ic: '🤝', name: 'Друг аила',      desc: 'Выполнить все задания жителей' },
  ];

  function open() { panel.classList.add('show'); card.replaceChildren(); card.scrollTop = 0; }
  function close() { panel.classList.remove('show'); clearInterval(quizTimer); }
  const isOpen = () => panel.classList.contains('show');

  /** Полный экран и горизонтальная ориентация (где браузер это умеет) */
  function fullscreenLandscape() {
    const root = document.documentElement;
    if (!root.requestFullscreen || document.fullscreenElement) return;
    root.requestFullscreen().then(() => {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    }).catch(() => {});
  }

  function button(text, onClick, cls = 'btn', parent = card) {
    const b = el('button', { className: cls, textContent: text }, parent);
    b.onclick = () => { G.Audio.unlock(); G.Audio.play('click'); onClick(); };
    return b;
  }

  // ---------- Главное меню ----------
  function menu({ onStart }) {
    open();
    el('h1', { textContent: 'Путь Манаса' }, card);
    el('p', { className: 'sub', textContent: 'Скачи по степи Ала-Тоо, собирай реликвии, отвечай на вопросы и защищайся от волков.' }, card);

    const best = G.Storage.get('best');
    if (best) el('p', { className: 'sub', html: `Рекорд: <b>${best}</b> · Побед: ${G.Storage.get('wins')}` }, card);

    el('div', { className: 'label', textContent: 'Сложность' }, card);
    const seg = el('div', { className: 'seg' }, card);
    const D = G.CONFIG.difficulty;
    let cur = G.Storage.get('difficulty');
    for (const k in D) {
      const b = el('button', { textContent: D[k].label, className: k === cur ? 'on' : '' }, seg);
      b.onclick = () => {
        cur = k; G.Storage.set('difficulty', k); G.Audio.play('click');
        [...seg.children].forEach(c => c.classList.toggle('on', c === b));
      };
    }

    button('▶  Начать путь', () => {
      if (G.isMobile) fullscreenLandscape();
      onStart(cur);
    }, 'btn wide');
    const row = el('div', { className: 'row', style: 'margin-top:8px' }, card);
    button('Как играть', () => help(() => menu({ onStart })), 'btn alt', row);
    button('Достижения', () => achievements(() => menu({ onStart })), 'btn alt', row);
    const row2 = el('div', { className: 'row', style: 'margin-top:8px' }, card);
    const snd = button(G.Audio.enabled ? '🔊 Звук' : '🔇 Звук', () => { snd.textContent = G.Audio.toggle() ? '🔊 Звук' : '🔇 Звук'; }, 'btn alt', row2);
    if (document.documentElement.requestFullscreen) {
      button('⛶ Весь экран', toggleFullscreen, 'btn alt', row2);
    }
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else fullscreenLandscape();
  }

  // ---------- Правила ----------
  function help(back) {
    open();
    el('h2', { textContent: 'Как играть' }, card);
    el('p', { textContent: 'Найди все золотые реликвии — к ближайшей ведёт стрелка вверху экрана. У каждой реликвии — факт о культуре и истории кыргызов и вопрос. Верные ответы подряд дают бонус.' }, card);
    el('p', { textContent: 'Стреляй по мишеням и волкам: лук сам доводит прицел до цели перед тобой, но на скаку и издалека точность ниже. Ночью волков больше, и выходит вожак стаи.' }, card);
    el('p', { textContent: 'В аиле живут люди: значок «!» — есть задание, «?» — тебя ждут. Заборы, барьеры, небольшие камни и даже укусы волков можно перепрыгнуть.' }, card);
    el('p', { textContent: 'У юрт с костром — безопасная стоянка: волки не подходят, здоровье восстанавливается, а колчан пополняется. В степи лежат колчаны со стрелами и чаши кымыза.' }, card);
    const keys = el('div', { className: 'keys' }, card);
    const rows = G.isTouch
      ? [['Джойстик слева', 'ехать в нужную сторону'], ['🏹', 'выстрел (держи — стреляет очередью)'], ['🐎', 'галоп, тратит выносливость'], ['⤴', 'прыжок'], ['💬', 'поговорить с жителем'], ['⏸', 'пауза']]
      : [['W A S D / стрелки', 'ехать и поворачивать'], ['Shift', 'галоп, тратит выносливость'], ['Пробел', 'прыжок'], ['F / клик', 'выстрел'], ['E / Enter', 'поговорить с жителем'], ['Esc / P', 'пауза']];
    rows.forEach(([k, d]) => { el('kbd', { textContent: k }, keys); el('span', { textContent: d }, keys); });
    button('Назад', back, 'btn wide');
  }

  // ---------- Достижения ----------
  function achievements(back) {
    open();
    el('h2', { textContent: 'Достижения' }, card);
    ACHIEVEMENTS.forEach(a => {
      const row = el('div', { className: 'ach' + (G.Storage.hasAch(a.id) ? ' got' : '') }, card);
      el('div', { className: 'ic', textContent: a.ic }, row);
      el('div', { html: `<b>${a.name}</b><small>${a.desc}</small>` }, row);
    });
    button('Назад', back, 'btn wide');
  }

  // ---------- Викторина ----------
  function quiz(relic, { index, total, onAnswer, onClose }) {
    open();
    const f = relic.fact;
    el('div', { className: 'tag', textContent: `${f.cat} · реликвия ${index} из ${total}` }, card);
    el('h2', { textContent: f.title }, card);
    el('p', { textContent: f.text }, card);
    el('p', { textContent: f.q, style: 'font-weight:700' }, card);
    const bar = el('div', { className: 'timer' }, card);
    const fill = el('div', {}, bar);
    const opts = el('div', { className: 'opts' }, card);
    const feedback = el('p', { style: 'font-weight:600' }, card);
    const next = button('Дальше', () => { close(); onClose(); }, 'btn hidden');

    const order = U.shuffle(f.opts.map((text, i) => ({ text, ok: i === f.ok })));
    const btns = [];
    let answered = false;
    const T = G.CONFIG.quizTime;
    let left = T;

    function finish(choice) {
      if (answered) return;
      answered = true;
      clearInterval(quizTimer);
      btns.forEach(b => { b.disabled = true; });
      const correctBtn = btns[order.findIndex(o => o.ok)];
      correctBtn.classList.add('ok');
      const ok = choice >= 0 && order[choice].ok;
      if (!ok && choice >= 0) btns[choice].classList.add('bad');
      // Быстрый ответ даёт бонус
      const res = onAnswer(ok, Math.round(left / T * 10));
      feedback.textContent = ok ? res.text : (choice < 0 ? 'Время вышло! ' : 'Не совсем. ') + 'Правильный ответ: ' + f.opts[f.ok];
      feedback.style.color = ok ? '#2e7d32' : '#b22222';
      next.classList.remove('hidden');
      next.focus();
    }

    order.forEach((o, i) => {
      const b = el('button', { textContent: o.text }, opts);
      b.onclick = () => finish(i);
      btns.push(b);
    });

    quizTimer = setInterval(() => {
      left -= 0.1;
      fill.style.width = Math.max(0, left / T * 100) + '%';
      if (left <= 0) finish(-1);
    }, 100);
  }

  // ---------- Разговор с жителем ----------
  function dialog(name, spec, onClose) {
    open();
    el('div', { className: 'tag', textContent: 'Житель' }, card);
    el('h2', { textContent: name }, card);
    el('p', { textContent: spec.text, style: 'white-space:pre-line' }, card);
    const row = el('div', { className: 'row' }, card);
    spec.actions.forEach(a => button(a.label, () => { close(); if (a.fn) a.fn(); onClose(); }, a.main ? 'btn' : 'btn alt', row));
  }

  // ---------- Пауза ----------
  function pause({ onResume, onRestart, onMenu }) {
    open();
    el('h2', { textContent: 'Пауза' }, card);
    button('▶  Продолжить', () => { close(); onResume(); }, 'btn wide');
    button('Как играть', () => help(() => pause({ onResume, onRestart, onMenu })), 'btn alt wide');
    const snd = button(G.Audio.enabled ? '🔊 Звук включён' : '🔇 Звук выключен',
      () => { snd.textContent = G.Audio.toggle() ? '🔊 Звук включён' : '🔇 Звук выключен'; }, 'btn alt wide');
    button('↻  Начать заново', onRestart, 'btn alt wide');
    button('Главное меню', onMenu, 'btn alt wide');
  }

  // ---------- Финал ----------
  function end({ won, score, stats, record, newAch, onRestart, onMenu }) {
    open();
    el('h1', { textContent: won ? 'Путь пройден!' : 'Всадник пал…' }, card);
    if (won) {
      const ratio = stats.correct / Math.max(1, stats.questions);
      const stars = 1 + (ratio >= 0.6 ? 1 : 0) + (ratio === 1 ? 1 : 0);
      el('div', { className: 'stars', textContent: '★'.repeat(stars) + '☆'.repeat(3 - stars) }, card);
    } else {
      el('p', { className: 'sub', textContent: 'Волки оказались сильнее. Держись ближе к кострам и не забывай про стрелы.' }, card);
    }
    if (record) el('p', { className: 'sub', html: '🎉 <b>Новый рекорд!</b>' }, card);

    const grid = el('div', { className: 'stats-grid' }, card);
    const mins = Math.floor(stats.time / 60), secs = Math.floor(stats.time % 60);
    [
      ['Счёт', score],
      ['Реликвии', `${G.Relics.collected}/${G.Relics.total}`],
      ['Верных ответов', `${stats.correct}/${stats.questions}`],
      ['Заданий выполнено', `${G.Quests.done}/${G.Quests.total}`],
      ['Барьеров взято', stats.hurdles],
      ['Волков побеждено', stats.wolves],
      ['Попаданий в мишени', `${stats.targets} (🎯 ${stats.bullseyes})`],
      ['Время', `${mins}:${String(secs).padStart(2, '0')}`],
    ].forEach(([k, v]) => el('div', { html: `${k}<b>${v}</b>` }, grid));

    if (newAch.length) {
      el('p', { textContent: 'Новые достижения:', style: 'font-weight:700;margin-bottom:4px' }, card);
      newAch.forEach(id => {
        const a = ACHIEVEMENTS.find(x => x.id === id);
        const row = el('div', { className: 'ach got' }, card);
        el('div', { className: 'ic', textContent: a.ic }, row);
        el('div', { html: `<b>${a.name}</b><small>${a.desc}</small>` }, row);
      });
    }
    if (won) el('p', { textContent: 'Расскажи друзьям, какой факт запомнился больше всего — и попробуй пройти путь снова: реликвии каждый раз другие.', style: 'margin-top:12px' }, card);
    button('↻  Играть снова', onRestart, 'btn wide');
    button('Главное меню', onMenu, 'btn alt wide');
  }

  return { menu, quiz, dialog, pause, end, close, isOpen, ACHIEVEMENTS };
})();
