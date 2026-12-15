// =====================================================================
//  hud.js — полоски, счёт, миникарта, компас, всплывающие сообщения
// =====================================================================
G.HUD = (() => {
  const $ = id => document.getElementById(id);
  const U = G.U;
  const root = $('hud'), hpBar = $('hpBar'), stBar = $('stBar'), stats = $('stats');
  const clockEl = $('clock'), compassArrow = $('compassArrow'), compassDist = $('compassDist');
  const comboEl = $('combo'), toasts = $('toasts'), floaters = $('floaters'), dmgEl = $('damage');
  const map = $('minimap'), mctx = map.getContext('2d');
  const MAP_RANGE = 130;
  const v3 = new THREE.Vector3();
  const questsEl = $('quests'), talkBtn = $('talkBtn');
  let questsHtml = '';

  function show(on) {
    root.classList.toggle('hidden', !on);
    $('touch').classList.toggle('hidden', !(on && G.isTouch));
  }

  function update(game) {
    const s = G.Player.s, P = G.CONFIG.player;
    hpBar.style.width = (s.hp / P.maxHp * 100) + '%';
    stBar.style.width = (s.stamina / s.maxStamina * 100) + '%';

    const html = G.Quests.tracker().map(q => `<div class="${q.ready ? 'ready' : ''}">${q.text}</div>`).join('');
    if (html !== questsHtml) { questsHtml = html; questsEl.innerHTML = html; }
    stBar.classList.toggle('tired', s.tired);
    stats.innerHTML =
      `Счёт: <b>${game.score}</b><br>` +
      `Реликвии: <b>${G.Relics.collected}/${G.Relics.total}</b><br>` +
      `Стрелы: <b>${s.arrows}</b>${s.arrows === 0 ? ' ⚠' : ''} · Волки: <b>${game.stats.wolves}</b>`;
    clockEl.textContent = (G.Sky.isNight ? '🌙 ' : '☀ ') + G.Sky.clock() + (game.inCamp ? ' · 🏕' : '');

    // Компас к ближайшей реликвии
    const n = G.Relics.nearest(s.x, s.z);
    if (n) {
      const ang = Math.atan2(n.r.x - s.x, n.r.z - s.z);
      const rel = U.angleDiff(G.Player.camYaw, ang);
      compassArrow.style.transform = `rotate(${-90 - rel * 180 / Math.PI}deg)`;
      compassDist.textContent = Math.round(n.d) + ' м';
    }

    comboEl.textContent = game.combo > 1 ? `Комбо ×${game.combo}` : '';
    comboEl.classList.toggle('show', game.combo > 1);
    drawMap(s);
  }

  // ---------- Миникарта (вращается вместе с камерой) ----------
  function drawMap(s) {
    const w = map.width, h = map.height, cx = w / 2, cy = h / 2, k = (w / 2) / MAP_RANGE;
    const yaw = G.Player.camYaw;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    mctx.clearRect(0, 0, w, h);
    mctx.save();
    mctx.beginPath(); mctx.arc(cx, cy, w / 2, 0, Math.PI * 2); mctx.clip();
    mctx.fillStyle = G.Sky.isNight ? 'rgba(15,25,40,.8)' : 'rgba(70,100,45,.75)';
    mctx.fillRect(0, 0, w, h);

    // мир → экран: вверх = направление камеры
    const proj = (x, z) => {
      const dx = x - s.x, dz = z - s.z;
      const rx = dx * cos - dz * sin;   // вправо
      const fz = dx * sin + dz * cos;   // вперёд
      return [cx - rx * k, cy - fz * k];
    };
    const dot = (x, z, r, color, clampEdge) => {
      let [px, py] = proj(x, z);
      const dd = Math.hypot(px - cx, py - cy);
      if (dd > w / 2 - r - 2) {
        if (!clampEdge) return;
        px = cx + (px - cx) / dd * (w / 2 - r - 2);
        py = cy + (py - cy) / dd * (w / 2 - r - 2);
      }
      mctx.fillStyle = color;
      mctx.beginPath(); mctx.arc(px, py, r, 0, Math.PI * 2); mctx.fill();
    };

    // граница мира
    const [bx, by] = proj(0, 0);
    mctx.strokeStyle = 'rgba(255,255,255,.3)'; mctx.lineWidth = 2;
    mctx.beginPath(); mctx.arc(bx, by, G.CONFIG.world.limit * k, 0, Math.PI * 2); mctx.stroke();

    G.Pickups.list.forEach(p => p.active && dot(p.x, p.z, 2, p.type === 'arrows' ? '#e8c08a' : '#ffffff'));
    G.Targets.list.forEach(t => dot(t.x, t.z, 3, '#f1c40f'));
    G.Terrain.camps.forEach(c => dot(c.x, c.z, 5, '#ff8a3d', true));
    G.Wolves.list.forEach(wf => !wf.dying && dot(wf.x, wf.z, wf.leader ? 5 : 3.5, '#ff3b3b'));
    G.Relics.list.forEach(r => !r.taken && dot(r.x, r.z, 4.5, '#ffd84a', true));
    G.People.list.forEach(p => {
      const m = G.Quests.marker(p.id);
      dot(p.px, p.pz, m ? 4.5 : 2.5, m === '?' ? '#c77dff' : m ? '#ff6ad5' : '#d8c8ff', m === '?');
    });
    G.Animals.lost().forEach(a => dot(a.x, a.z, 4, '#5ad8ff', true));
    mctx.restore();

    // игрок — стрелка в центре
    mctx.fillStyle = '#fff';
    mctx.beginPath();
    mctx.moveTo(cx, cy - 7); mctx.lineTo(cx + 5, cy + 5); mctx.lineTo(cx, cy + 2); mctx.lineTo(cx - 5, cy + 5);
    mctx.closePath(); mctx.fill();
  }

  // ---------- Сообщения ----------
  function toast(text, kind = '') {
    const t = U.el('div', { className: 'toast ' + kind, textContent: text }, toasts);
    while (toasts.children.length > 4) toasts.firstChild.remove();
    setTimeout(() => t.remove(), 3100);
  }

  /** Всплывающий текст над точкой мира */
  function floater(text, worldPos, bad = false) {
    v3.copy(worldPos).project(G.World.camera);
    if (v3.z > 1) return;
    const x = (v3.x * 0.5 + 0.5) * G.view.w, y = (-v3.y * 0.5 + 0.5) * G.view.h;
    const f = U.el('div', { className: 'floater' + (bad ? ' bad' : ''), textContent: text }, floaters);
    f.style.left = x + 'px'; f.style.top = y + 'px';
    setTimeout(() => f.remove(), 1000);
  }

  let dmgTimer = 0;
  function damageFlash() {
    dmgEl.style.opacity = 1;
    clearTimeout(dmgTimer);
    dmgTimer = setTimeout(() => { dmgEl.style.opacity = 0; }, 250);
  }

  /** Кнопка «Поговорить», когда рядом житель */
  function setTalk(name) {
    talkBtn.classList.toggle('hidden', !name);
    if (name) {
      const text = `💬 ${name}` + (G.isTouch ? '' : ' — E');
      if (talkBtn.textContent !== text) talkBtn.textContent = text;
    }
  }

  return { show, update, toast, floater, damageFlash, setTalk };
})();
