// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Confetti & Visual Effects
// Canvas confetti, XP popups, toast notifications
// ═══════════════════════════════════════════════════════════════

// ── Confetti System ──
let confettiCanvas = null;
let confettiCtx = null;
let confettiParticles = [];
let confettiAnimating = false;

const CONFETTI_COLORS = [
  '#6c3ce0', '#9b59f0', '#00d4ff', '#00e5a0',
  '#ffb347', '#ff6b9d', '#c39bff', '#47d4ff',
];

class ConfettiParticle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 12;
    this.vy = -Math.random() * 15 - 5;
    this.gravity = 0.4;
    this.drag = 0.98;
    this.rotation = Math.random() * 360;
    this.rotationSpeed = (Math.random() - 0.5) * 15;
    this.width = Math.random() * 8 + 4;
    this.height = Math.random() * 4 + 2;
    this.color = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
    this.opacity = 1;
    this.life = 1;
  }
  
  update() {
    this.vy += this.gravity;
    this.vx *= this.drag;
    this.x += this.vx;
    this.y += this.vy;
    this.rotation += this.rotationSpeed;
    this.life -= 0.008;
    this.opacity = this.life;
    return this.life > 0;
  }
  
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.globalAlpha = this.opacity;
    ctx.fillStyle = this.color;
    ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
    ctx.restore();
  }
}

function initConfettiCanvas() {
  confettiCanvas = document.getElementById('confetti-canvas');
  if (!confettiCanvas) return;
  confettiCtx = confettiCanvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
}

function resizeCanvas() {
  if (!confettiCanvas) return;
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}

function animateConfetti() {
  if (!confettiCtx) return;
  
  confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  
  confettiParticles = confettiParticles.filter(p => {
    const alive = p.update();
    if (alive) p.draw(confettiCtx);
    return alive;
  });
  
  if (confettiParticles.length > 0) {
    requestAnimationFrame(animateConfetti);
  } else {
    confettiAnimating = false;
  }
}

export function triggerConfetti(x, y) {
  if (!confettiCanvas) initConfettiCanvas();
  if (!confettiCtx) return;
  
  const cx = x || window.innerWidth / 2;
  const cy = y || window.innerHeight / 3;
  
  for (let i = 0; i < 80; i++) {
    confettiParticles.push(new ConfettiParticle(cx, cy));
  }
  
  if (!confettiAnimating) {
    confettiAnimating = true;
    animateConfetti();
  }
}

// ── XP Popup ──
export function showXPPopup(amount) {
  const popup = document.createElement('div');
  popup.className = 'xp-popup';
  popup.textContent = `+${amount} XP`;
  document.body.appendChild(popup);
  
  setTimeout(() => popup.remove(), 1600);
}

// ── Toast Notifications ──
let toastContainer = null;

export function showToast(message, type = 'info', duration = 3500) {
  if (!toastContainer) {
    toastContainer = document.getElementById('toast-container');
  }
  if (!toastContainer) return;
  
  const iconMap = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️',
    xp: '⚡',
  };
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${iconMap[type] || 'ℹ️'}</span>
    <span class="toast-message">${message}</span>
  `;
  
  toastContainer.appendChild(toast);
  
  setTimeout(() => {
    toast.classList.add('toast-exit');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// Initialize on load
export function initEffects() {
  initConfettiCanvas();
}
