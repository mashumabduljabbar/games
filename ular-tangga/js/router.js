export class Router {
  constructor(rootEl, routes = {}) {
    this.rootEl = rootEl;
    this.routes = routes;
    this.currentCleanup = null;
    this.currentRoute = null;
  }

  init() {
    window.addEventListener('hashchange', () => {
      const route = this.getHashRoute();
      this.navigate(route, { fromHash: true });
    });
  }

  getHashRoute() {
    const raw = (window.location.hash || '#home').replace(/^#/, '');
    return raw.split('?')[0] || 'home';
  }

  async navigate(route, params = {}) {
    const target = this.routes[route] ? route : 'home';
    if (!params.fromHash && window.location.hash !== `#${target}`) {
      window.location.hash = `#${target}`;
      return;
    }
    if (typeof this.currentCleanup === 'function') {
      this.currentCleanup();
      this.currentCleanup = null;
    }
    this.currentRoute = target;
    this.rootEl.innerHTML = '';
    const cleanup = await this.routes[target](this.rootEl, params);
    if (typeof cleanup === 'function') {
      this.currentCleanup = cleanup;
    }
  }
}
