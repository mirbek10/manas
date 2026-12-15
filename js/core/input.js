// =====================================================================
//  input.js — клавиатура, мышь и сенсорное управление
//  Наружу отдаёт единое состояние: G.Input.state
// =====================================================================
G.Input = (() => {
  const keys = {};
  const state = {
    turn: 0, throttle: 0,          // клавиатура (танковое управление)
    stick: { x: 0, y: 0, active: false }, // джойстик (направление относительно камеры)
    gallop: false, shoot: false,
    jump: false, interact: false,  // одиночные нажатия
  };
  let jumpHit = false, talkHit = false;
  const handlers = { pause: null };

  // ---------- Клавиатура ----------
  addEventListener('keydown', e => {
    keys[e.code] = true;
    if (!e.repeat && e.code === 'Space') jumpHit = true;
    if (!e.repeat && (e.code === 'KeyE' || e.code === 'Enter')) talkHit = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if ((e.code === 'Escape' || e.code === 'KeyP') && handlers.pause) handlers.pause();
    G.Audio.unlock();
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  // ---------- Мышь: клик по сцене = выстрел ----------
  let mouseShoot = false;
  addEventListener('mousedown', e => {
    if (e.button === 0 && e.target.tagName === 'CANVAS') mouseShoot = true;
  });
  addEventListener('mouseup', () => { mouseShoot = false; });

  // ---------- Сенсорный джойстик ----------
  const stickEl = document.getElementById('stick');
  const knob = document.getElementById('stickKnob');
  let stickId = null;

  function moveStick(e) {
    const r = stickEl.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const max = r.width / 2;
    let [dx, dy] = G.view.toLocal(e.clientX - cx, e.clientY - cy);
    const len = Math.hypot(dx, dy);
    if (len > max) { dx *= max / len; dy *= max / len; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const m = Math.min(1, len / max);
    state.stick.x = m < 0.15 ? 0 : dx / max;
    state.stick.y = m < 0.15 ? 0 : -dy / max;
    state.stick.active = m >= 0.15;
  }
  function releaseStick() {
    stickId = null;
    knob.style.transform = '';
    state.stick.x = state.stick.y = 0;
    state.stick.active = false;
  }
  stickEl.addEventListener('pointerdown', e => {
    e.preventDefault();
    G.Audio.unlock();
    stickId = e.pointerId;
    stickEl.setPointerCapture(e.pointerId);
    moveStick(e);
  });
  stickEl.addEventListener('pointermove', e => { if (e.pointerId === stickId) moveStick(e); });
  stickEl.addEventListener('pointerup', e => { if (e.pointerId === stickId) releaseStick(); });
  stickEl.addEventListener('pointercancel', releaseStick);

  // ---------- Сенсорные кнопки ----------
  function bindHold(id, prop) {
    const b = document.getElementById(id);
    const on = e => { e.preventDefault(); G.Audio.unlock(); state[prop + 'Touch'] = true; b.classList.add('active'); };
    const off = () => { state[prop + 'Touch'] = false; b.classList.remove('active'); };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointerleave', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  bindHold('btnShoot', 'shoot');
  bindHold('btnGallop', 'gallop');

  document.getElementById('btnJump').addEventListener('pointerdown', e => { e.preventDefault(); G.Audio.unlock(); jumpHit = true; });
  document.getElementById('talkBtn').addEventListener('click', () => { talkHit = true; });

  // Запрет масштабирования двойным тапом / жестами (iOS)
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());

  /** Пересчитать итоговое состояние — раз в кадр */
  function poll() {
    state.turn = ((keys.ArrowLeft || keys.KeyA) ? 1 : 0) - ((keys.ArrowRight || keys.KeyD) ? 1 : 0);
    state.throttle = ((keys.ArrowUp || keys.KeyW) ? 1 : 0) - ((keys.ArrowDown || keys.KeyS) ? 1 : 0);
    state.gallop = !!(keys.ShiftLeft || keys.ShiftRight || state.gallopTouch);
    state.shoot = !!(keys.KeyF || mouseShoot || state.shootTouch);
    state.jump = jumpHit;
    state.interact = talkHit;
    jumpHit = talkHit = false;
    return state;
  }

  function reset() {
    for (const k in keys) keys[k] = false;
    mouseShoot = false;
    jumpHit = talkHit = false;
    state.shootTouch = state.gallopTouch = false;
    releaseStick();
  }

  return { state, poll, reset, onPause: fn => { handlers.pause = fn; } };
})();
