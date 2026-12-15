// =====================================================================
//  config.js — общие настройки игры и пространство имён G
// =====================================================================
window.G = window.G || {};

G.isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
G.isMobile = G.isTouch && Math.min(screen.width, screen.height) < 900;

G.CONFIG = {
  world: {
    size: 900,          // размер плоскости земли
    limit: 330,         // граница, за которую нельзя выехать
    safeRadius: 9,      // радиус «безопасной» зоны у юрты
  },
  player: {
    maxHp: 100,
    maxStamina: 100,
    speed: 14,
    gallopMul: 1.75,
    turnSpeed: 2.3,
    staminaDrain: 28,   // в секунду при галопе
    staminaRegen: 16,
    maxArrows: 20,
    jumpSpeed: 11,
    gravity: 27,
    jumpCost: 10,
    fireDelay: 0.38,
    arrowSpeed: 48,
  },
  wolves: {
    max: 6,
    maxNight: 11,
    speed: 9.5,
    nightSpeed: 11.5,
    damage: 12,
    hp: 2,
    respawn: 7,         // секунд между появлениями
  },
  dayLength: 150,       // длительность суток в секундах
  quizTime: 20,         // секунд на ответ
  // Уровни сложности
  difficulty: {
    easy:   { label: 'Лёгкий',  wolfMul: 0.6, dmgMul: 0.6, aim: 0.35 },
    normal: { label: 'Обычный', wolfMul: 1.0, dmgMul: 1.0, aim: 0.22 },
    hard:   { label: 'Батыр',   wolfMul: 1.4, dmgMul: 1.5, aim: 0.10 },
  },
  // Качество графики подбирается под устройство
  quality: G.isMobile
    ? { pixelRatio: 1.5, shadows: true, shadowMap: 1024, grass: 700, trees: 60 }
    : { pixelRatio: 2,   shadows: true, shadowMap: 2048, grass: 1800, trees: 120 },
};
