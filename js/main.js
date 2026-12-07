// =====================================================================
//  main.js — точка входа
// =====================================================================
(function () {
  if (G.isTouch) document.body.classList.add('touch');
  document.getElementById('loading').remove();
  G.Game.run();
})();
