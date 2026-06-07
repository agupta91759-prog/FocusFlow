// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Client-Side Router
// Hash-based routing with transitions
// ═══════════════════════════════════════════════════════════════

const routes = {};
let currentRoute = null;
let currentCleanup = null;
let contentEl = null;

export function registerRoute(path, handler) {
  routes[path] = handler;
}

export function navigate(path) {
  window.location.hash = path;
}

export function getCurrentRoute() {
  return currentRoute;
}

export function initRouter(containerEl) {
  contentEl = containerEl;
  
  window.addEventListener('hashchange', () => handleRoute());
  
  // Initial route
  if (!window.location.hash) {
    window.location.hash = '#/dashboard';
  } else {
    handleRoute();
  }
}

async function handleRoute() {
  const hash = window.location.hash || '#/dashboard';
  const route = routes[hash];
  
  if (!route) {
    navigate('#/dashboard');
    return;
  }
  
  // Cleanup previous route
  if (currentCleanup && typeof currentCleanup === 'function') {
    currentCleanup();
  }
  
  currentRoute = hash;
  
  // Update active nav
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.route === hash);
  });
  
  // Transition out
  if (contentEl.children.length) {
    contentEl.style.opacity = '0';
    contentEl.style.transform = 'translateY(10px)';
    await new Promise(r => setTimeout(r, 150));
  }
  
  // Clear content
  contentEl.innerHTML = '';
  
  // Render new route
  try {
    const cleanup = await route(contentEl);
    currentCleanup = cleanup;
  } catch (err) {
    console.error('Route render error:', err);
    contentEl.innerHTML = `
      <div class="page">
        <div class="empty-state">
          <div class="empty-state-icon">⚠️</div>
          <h2 class="empty-state-title">Something went wrong</h2>
          <p class="empty-state-text">${err.message}</p>
          <button class="btn btn-primary" onclick="location.hash='#/dashboard'">Go to Dashboard</button>
        </div>
      </div>
    `;
  }
  
  // Transition in
  contentEl.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
  contentEl.style.opacity = '1';
  contentEl.style.transform = 'translateY(0)';
  
  // Re-initialize icons
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

export default { registerRoute, navigate, initRouter, getCurrentRoute };
