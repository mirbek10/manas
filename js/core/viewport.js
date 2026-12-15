// =====================================================================
//  viewport.js — на телефоне игра всегда горизонтальная (16:9).
//  Если телефон держат вертикально, всё приложение поворачивается на 90°.
// =====================================================================
G.view = (() => {
  const app = document.getElementById('app');
  const listeners = [];
  const view = {
    w: innerWidth, h: innerHeight, rotated: false,
    /** Смещение пальца по экрану → смещение в координатах игры */
    toLocal(dx, dy) { return view.rotated ? [dy, -dx] : [dx, dy]; },
    onChange(fn) { listeners.push(fn); fn(); },
  };

  function apply() {
    const W = innerWidth, H = innerHeight;
    view.rotated = G.isTouch && H > W && W < 900;
    view.w = view.rotated ? H : W;
    view.h = view.rotated ? W : H;
    app.style.width = view.w + 'px';
    app.style.height = view.h + 'px';
    app.style.transform = view.rotated ? `translate(${W}px, 0) rotate(90deg)` : 'none';
    document.body.classList.toggle('rotated', view.rotated);
    document.body.classList.toggle('compact', view.h < 500 || view.w < 640);
    listeners.forEach(fn => fn());
  }

  addEventListener('resize', apply);
  addEventListener('orientationchange', () => setTimeout(apply, 250));
  apply();
  return view;
})();
