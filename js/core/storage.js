// =====================================================================
//  storage.js — рекорды, достижения и настройки в localStorage
// =====================================================================
G.Storage = (() => {
  const KEY = 'manas-path-v2';
  const defaults = { best: 0, games: 0, wins: 0, achievements: {}, sound: true, difficulty: 'normal' };
  let data;
  try { data = Object.assign({}, defaults, JSON.parse(localStorage.getItem(KEY) || '{}')); }
  catch (e) { data = Object.assign({}, defaults); }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* приватный режим */ }
  }

  return {
    get: k => data[k],
    set(k, v) { data[k] = v; save(); },
    hasAch: id => !!data.achievements[id],
    unlockAch(id) {
      if (data.achievements[id]) return false;
      data.achievements[id] = Date.now();
      save();
      return true;
    },
    submitScore(score, won) {
      data.games++;
      if (won) data.wins++;
      const record = score > data.best;
      if (record) data.best = score;
      save();
      return record;
    },
  };
})();
