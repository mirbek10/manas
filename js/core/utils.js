// =====================================================================
//  utils.js — мелкие помощники: математика, DOM, высота рельефа
// =====================================================================
G.U = {
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  rand: (a, b) => a + Math.random() * (b - a),
  pick: arr => arr[Math.floor(Math.random() * arr.length)],
  dist2: (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz),

  /** Кратчайшая разница углов в диапазоне [-PI, PI] */
  angleDiff(a, b) {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  },

  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },

  /** Создать DOM-элемент */
  el(tag, props = {}, parent) {
    const e = document.createElement(tag);
    for (const k in props) {
      if (k === 'style') e.style.cssText = props[k];
      else if (k === 'html') e.innerHTML = props[k];
      else e[k] = props[k];
    }
    if (parent) parent.appendChild(e);
    return e;
  },

  /** Высота земли в точке (x, z). Центр мира — ровная площадка. */
  groundY(x, z) {
    const h = Math.sin(x * 0.02) * 3 + Math.cos(z * 0.03) * 2.5 + Math.sin((x + z) * 0.07) * 1.2;
    const edge = Math.max(0, Math.hypot(x, z) - 260) * 0.12; // предгорья у края
    return h * Math.min(1, Math.hypot(x, z) / 30) + edge * edge * 0.15;
  },

  /** Случайная точка, не ближе minDist к уже занятым */
  freeSpot(taken, minDist, radius, tries = 60) {
    for (let i = 0; i < tries; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * radius;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (taken.every(p => Math.hypot(p[0] - x, p[1] - z) > minDist)) return [x, z];
    }
    return [G.U.rand(-radius, radius), G.U.rand(-radius, radius)];
  },
};
