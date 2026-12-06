class FondsAleatoiresCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `
      <style>
        ha-card { padding: 12px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
        button { border: 0; border-radius: 8px; padding: 9px 12px; cursor: pointer;
          color: var(--text-primary-color); background: var(--primary-color); font: inherit; }
        button:disabled { opacity: .6; cursor: wait; }
        span { color: var(--secondary-text-color); font-size: .9em; }
        :host([floating]) {
          position: fixed; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom));
          z-index: 20; max-width: calc(100vw - 24px);
        }
        :host([floating]) ha-card {
          padding: 0; gap: 6px; justify-content: flex-end;
          background: transparent; border: 0; box-shadow: none;
        }
        :host([floating]) button {
          display: grid; place-items: center; padding: 0; width: 36px; height: 36px;
          border-radius: 50%; color: #fff; background: #514790;
          box-shadow: 0 1px 5px #0005;
        }
        :host([floating]) button:hover { background: #6558ae; }
        :host([floating]) button:focus-visible { outline: 2px solid white; outline-offset: 2px; }
        :host([floating]) ha-icon { --mdc-icon-size: 19px; }
        :host([floating]) span { max-width: 33ch; padding: 4px 8px; border-radius: 6px;
          background: var(--card-background-color); }
        :host([floating]) span:empty { display: none; }
        button[hidden] { display: none !important; }
      </style>
      <ha-card>
        <button type="button" class="change">Changer le fond</button>
        <button type="button" class="pause">Pause</button>
        <span role="status"></span>
      </ha-card>`;
    this.changeButton = this.shadowRoot.querySelector(".change");
    this.pauseButton = this.shadowRoot.querySelector(".pause");
    this.status = this.shadowRoot.querySelector("[role=status]");
    this.changeButton.onclick = () => this.update(true);
    this.pauseButton.onclick = () => {
      this.paused = !this.paused;
      this.renderButtons();
      this.schedule();
    };
  }

  renderButtons() {
    const buttons = [
      [this.changeButton, "Changer le fond", "mdi:shuffle-variant"],
      [this.pauseButton, this.paused ? "Reprendre" : "Pause", this.paused ? "mdi:play" : "mdi:pause"],
    ];
    for (const [button, label, icon] of buttons) {
      button.textContent = label;
      button.title = label;
      button.setAttribute("aria-label", label);
      if (this.hasAttribute("floating")) {
        const graphic = document.createElement("ha-icon");
        graphic.setAttribute("icon", icon);
        graphic.setAttribute("aria-hidden", "true");
        button.replaceChildren(graphic);
      }
    }
  }

  static getStubConfig() {
    return { folder: "Pictures/backgrounds", interval_minutes: 15 };
  }

  setConfig(config) {
    const interval = config.interval_minutes ?? 15;
    const folder = config.folder;
    const collection = config.collection;
    const validFolder = typeof folder === "string" && folder.length <= 240 &&
      /^[A-Za-z0-9_][A-Za-z0-9_ .-]*(?:\/[A-Za-z0-9_][A-Za-z0-9_ .-]*)*$/.test(folder);
    const validCollection = typeof collection === "string" &&
      /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(collection);
    if (folder === undefined ? !validCollection : !validFolder || collection !== undefined) {
      throw new Error("Indique un chemin relatif à www dans folder, ou une collection.");
    }
    if (!Number.isFinite(interval) || interval < 0 || interval > 1440) {
      throw new Error("interval_minutes doit être compris entre 0 et 1440.");
    }
    this.config = { source: folder === undefined ? { collection } : { folder }, interval };
    this.pauseButton.hidden = interval === 0;
    this.teardown();
    this.start();
  }

  set hass(value) {
    this.homeAssistant = value;
    this.start();
  }

  connectedCallback() {
    this.renderButtons();
    this.start();
  }

  disconnectedCallback() {
    this.teardown();
  }

  getCardSize() {
    return 1;
  }

  start() {
    if (!this.isConnected || !this.config || !this.homeAssistant || this.running) return;
    this.running = true;
    this.generation = Symbol();
    this.update(true);
  }

  teardown() {
    this.running = false;
    this.generation = Symbol();
    this.busy = false;
    this.changeButton.disabled = false;
    clearTimeout(this.timer);
    this.layer?.remove();
    this.layer = null;
    this.current = null;
  }

  schedule() {
    clearTimeout(this.timer);
    if (!this.running || this.paused || this.busy || !this.config.interval) return;
    this.timer = setTimeout(() => this.update(true), this.config.interval * 60000);
  }

  findBackground() {
    let node = this;
    while (node) {
      if (node.localName === "hui-view-container") {
        const background = node.querySelector("hui-view-background");
        if (background) return background;
      }
      if (node.localName === "hui-root") {
        return node.shadowRoot?.querySelector("hui-view-background");
      }
      node = node.parentNode ?? node.host;
    }
  }

  display(item, target) {
    if (!this.layer || this.layer.parentNode !== target) {
      this.layer?.remove();
      this.layer = document.createElement("div");
      Object.assign(this.layer.style, {
        position: "absolute", inset: "0", zIndex: "1", pointerEvents: "none",
        overflow: "hidden",
      });
      target.append(this.layer);
    }
    const media = document.createElement(item.video ? "video" : "img");
    Object.assign(media.style, { width: "100%", height: "100%", objectFit: "cover" });
    media.setAttribute("aria-hidden", "true");
    if (item.video) {
      media.autoplay = true;
      media.loop = true;
      media.muted = true;
      media.playsInline = true;
    } else {
      media.alt = "";
    }
    media.src = item.url;
    this.layer.replaceChildren(media);
    this.current = item.url;
  }

  async update(retry) {
    if (!this.running || this.busy) return;
    const generation = this.generation;
    this.busy = true;
    this.changeButton.disabled = true;
    clearTimeout(this.timer);
    this.timer = null;
    try {
      const items = await this.homeAssistant.callWS({
        type: "fonds_aleatoires/list",
        ...this.config.source,
      });
      if (generation !== this.generation) return;
      const target = this.findBackground()?.shadowRoot;
      if (!target) {
        this.status.textContent = "Fond de la vue introuvable.";
        if (retry && !this.timer) {
          this.busy = false;
          this.timer = setTimeout(() => this.update(false), 350);
        }
        return;
      }
      const choices = items.filter(item => item.url !== this.current);
      if (choices.length) this.display(choices[Math.floor(Math.random() * choices.length)], target);
      if (!items.length) {
        this.layer?.remove();
        this.layer = null;
        this.current = null;
      }
      this.status.textContent = items.length ? "" : "Dossier vide ou introuvable.";
    } catch (error) {
      if (generation === this.generation) {
        const detail = error?.message || error?.code;
        this.status.textContent = detail ? `Fonds : ${detail}` : "Catalogue indisponible.";
      }
    } finally {
      if (generation === this.generation) {
        this.busy = false;
        this.changeButton.disabled = false;
        if (!this.timer) this.schedule();
      }
    }
  }
}

class FondsAleatoiresDashboard extends FondsAleatoiresCard {
  findBackground() {
    return this.dashboardRoot?.shadowRoot?.querySelector("hui-view-background");
  }
}

if (!customElements.get("fonds-aleatoires-card")) {
  customElements.define("fonds-aleatoires-card", FondsAleatoiresCard);
  (window.customCards ??= []).push({
    type: "fonds-aleatoires-card", name: "Fonds aléatoires",
    description: "Rotation automatique et manuelle depuis un dossier local.",
  });
}

function findLovelaceRoot(node) {
  if (!node) return null;
  if (node.localName === "hui-root") return node;
  const tree = node.shadowRoot ?? node;
  const direct = tree.querySelector("hui-root");
  if (direct) return direct;
  for (const child of tree.querySelectorAll("*")) {
    if (!child.shadowRoot) continue;
    const root = findLovelaceRoot(child);
    if (root) return root;
  }
  return null;
}

function installDashboardBackground(params) {
  const dashboard = params.get("dashboard");
  if (!dashboard) return;
  const component = "fonds-aleatoires-dashboard";
  if (!customElements.get(component)) {
    customElements.define(component, FondsAleatoiresDashboard);
  }
  const key = Symbol.for(`fonds-aleatoires/dashboard/${dashboard}`);
  if (window[key]) return;

  const control = document.createElement(component);
  control.setAttribute("floating", "");
  try {
    control.setConfig({
      folder: params.get("folder") ?? "Pictures/backgrounds",
      interval_minutes: Number(params.get("interval") ?? 15),
    });
  } catch (error) {
    console.error("Fonds aléatoires :", error.message);
    return;
  }
  window[key] = control;

  const syncDashboard = () => {
    if (location.pathname.split("/")[1] !== dashboard) {
      control.remove();
      control.dashboardRoot = null;
      return;
    }

    let root = control.dashboardRoot;
    if (!root?.isConnected || !control.findBackground()) {
      root = findLovelaceRoot(document.querySelector("home-assistant"));
      control.dashboardRoot = root;
    }
    const target = control.findBackground()?.shadowRoot;
    if (!root?.hass || !target || !document.body) return;

    control.hass = root.hass;
    if (!control.isConnected) document.body.append(control);
    if (control.layer && control.layer.parentNode !== target) {
      target.append(control.layer);
    }
  };
  window.addEventListener("location-changed", syncDashboard);
  window.addEventListener("popstate", syncDashboard);
  setInterval(syncDashboard, 750);
  syncDashboard();
}

function installManagedBackgrounds() {
  let dashboard;
  let nextAttempt = 0;
  let root;
  let control;
  let request;
  let signature;

  const syncDashboard = async () => {
    const active = location.pathname.split("/")[1];
    if (active !== dashboard) {
      control?.remove();
      control = null;
      signature = null;
      root = null;
      request = null;
      dashboard = active;
      nextAttempt = 0;
    }

    const oldTarget = control?.findBackground()?.shadowRoot;
    if (!root?.isConnected || (control && !oldTarget)) {
      root = findLovelaceRoot(document.querySelector("home-assistant"));
    }
    const target = root?.shadowRoot?.querySelector("hui-view-background")?.shadowRoot;
    if (!root?.hass || !target || !document.body) return;
    if (control) {
      control.dashboardRoot = root;
      control.hass = root.hass;
      if (control.layer && control.layer.parentNode !== target) {
        target.append(control.layer);
      }
    }
    if (request || Date.now() < nextAttempt) return;
    const pending = Symbol();
    request = pending;
    nextAttempt = Date.now() + 10000;
    try {
      const settings = await root.hass.callWS({
        type: "fonds_aleatoires/settings",
        dashboard,
      });
      if (request !== pending || location.pathname.split("/")[1] !== active) return;
      const currentSignature = JSON.stringify(settings);
      if (signature === currentSignature) return;
      if (!settings) {
        control?.remove();
        control = null;
      } else {
        if (!control) {
          control = document.createElement("fonds-aleatoires-dashboard");
          control.setAttribute("floating", "");
        }
        control.dashboardRoot = root;
        control.setConfig({ folder: settings.folder, interval_minutes: settings.interval });
        control.hass = root.hass;
        if (!control.isConnected) document.body.append(control);
      }
      signature = currentSignature;
    } catch (error) {
      console.warn("Fonds aléatoires : réglages indisponibles.", error);
    } finally {
      if (request === pending) request = null;
    }
  };
  window.addEventListener("location-changed", syncDashboard);
  window.addEventListener("popstate", syncDashboard);
  setInterval(syncDashboard, 1000);
  syncDashboard();
}

const params = new URL(import.meta.url).searchParams;
if (params.has("managed")) {
  if (!customElements.get("fonds-aleatoires-dashboard")) {
    customElements.define("fonds-aleatoires-dashboard", FondsAleatoiresDashboard);
  }
  installManagedBackgrounds();
} else {
  installDashboardBackground(params);
}
