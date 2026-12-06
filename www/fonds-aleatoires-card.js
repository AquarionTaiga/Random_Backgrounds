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
      this.pauseButton.textContent = this.paused ? "Reprendre" : "Pause";
      this.schedule();
    };
  }

  static getStubConfig() {
    return { collection: "salon", interval_minutes: 15 };
  }

  setConfig(config) {
    const interval = config.interval_minutes ?? 15;
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(config.collection ?? "")) {
      throw new Error("Indique un nom de dossier valide dans collection.");
    }
    if (!Number.isFinite(interval) || interval < 0 || interval > 1440) {
      throw new Error("interval_minutes doit être compris entre 0 et 1440.");
    }
    this.config = { collection: config.collection, interval };
    this.pauseButton.hidden = interval === 0;
    this.teardown();
    this.start();
  }

  set hass(value) {
    this.homeAssistant = value;
    this.start();
  }

  connectedCallback() {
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
        collection: this.config.collection,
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
    } catch {
      if (generation === this.generation) {
        this.status.textContent = "Catalogue indisponible. Vérifie l’intégration Home Assistant.";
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

if (!customElements.get("fonds-aleatoires-card")) {
  customElements.define("fonds-aleatoires-card", FondsAleatoiresCard);
  (window.customCards ??= []).push({
    type: "fonds-aleatoires-card", name: "Fonds aléatoires",
    description: "Rotation automatique et manuelle depuis un dossier local.",
  });
}
