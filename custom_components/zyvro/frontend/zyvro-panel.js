// Le panneau Zyvro de Home Assistant : un coup d'œil sur le Mac connecté, ses
// sessions d'agent, le navigateur de Studio, la dernière image regardée par
// l'assistant et l'activité récente.
//
// Sans étape de construction ni dépendance : un élément personnalisé que Home
// Assistant monte avec `hass`. L'état arrive par l'abonnement
// `zyvro/panel/subscribe` (une fois à l'ouverture, puis à chaque changement) ;
// on ne redessine que quand il change, pas à chaque mise à jour de `hass` —
// celle-ci arrive à chaque changement d'état de n'importe quelle entité de la
// maison.

const TEXT = {
  fr: {
    title: "Zyvro",
    connected: "Connecté",
    disconnected: "Déconnecté",
    none: "Aucun Mac connecté",
    noneHelp: "Dans Zyvro Studio : Réglages › Home Assistant › Connecter. Le Mac se connecte quand tu le décides, et reste connecté tant que Studio est ouvert.",
    notConfigured: "L'intégration Zyvro Studio n'est pas configurée.",
    sessions: "Sessions d'agent",
    noSessions: "Aucune session ouverte.",
    projects: "Projets ouverts",
    browser: "Navigateur de Studio",
    browserLoad: "Voir les pages ouvertes",
    browserReload: "Actualiser",
    browserEmpty: "Aucune page ouverte.",
    headless: "sans tête",
    active: "affiché",
    image: "Dernière image regardée par l'assistant",
    noImage: "L'assistant n'a encore rien regardé depuis le démarrage.",
    question: "Question",
    answer: "Réponse",
    activity: "Activité récente",
    noActivity: "Rien depuis le démarrage de Home Assistant.",
    vision: "Vision",
    visionAuto: "automatique",
    states: { working: "Travaille", waiting: "Attend sur le Mac", idle: "Au repos", unknown: "Inconnu" },
    ago: (s) => (s < 60 ? "à l'instant" : s < 3600 ? `il y a ${Math.floor(s / 60)} min` : s < 86400 ? `il y a ${Math.floor(s / 3600)} h` : `il y a ${Math.floor(s / 86400)} j`),
    count: (n) => (n === 0 ? "aucune session" : n === 1 ? "1 session" : `${n} sessions`),
    background: (n) => (n === 1 ? "1 tâche de fond" : `${n} tâches de fond`),
    connectedAgo: (ago) => `connecté ${ago}`,
    seenAgo: (ago) => `vu ${ago}`,
    act: {
      connected: (a) => `Connecté${a.version ? ` (Studio ${a.version})` : ""}`,
      disconnected: () => "Déconnecté",
      session_opened: (a) => `Session « ${a.name} » ouverte${a.project ? ` (${a.project})` : ""}`,
      session_closed: (a) => `Session « ${a.name} » fermée`,
      turn_finished: (a) => `« ${a.name} » a fini son tour`,
      waiting: (a) => `« ${a.name} » attend quelqu'un sur le Mac`,
      command: (a) => (a.error ? `${a.command} : ${a.error}` : `${a.command} (${a.seconds} s)`),
    },
  },
  en: {
    title: "Zyvro",
    connected: "Connected",
    disconnected: "Disconnected",
    none: "No Mac connected",
    noneHelp: "In Zyvro Studio: Settings › Home Assistant › Connect. The Mac connects when you decide, and stays connected while Studio is open.",
    notConfigured: "The Zyvro Studio integration is not set up.",
    sessions: "Agent sessions",
    noSessions: "No session open.",
    projects: "Open projects",
    browser: "Studio's browser",
    browserLoad: "Show open pages",
    browserReload: "Refresh",
    browserEmpty: "No page open.",
    headless: "headless",
    active: "shown",
    image: "Last image the assistant looked at",
    noImage: "The assistant has not looked at anything since startup.",
    question: "Question",
    answer: "Answer",
    activity: "Recent activity",
    noActivity: "Nothing since Home Assistant started.",
    vision: "Vision",
    visionAuto: "automatic",
    states: { working: "Working", waiting: "Waiting at the Mac", idle: "Idle", unknown: "Unknown" },
    ago: (s) => (s < 60 ? "just now" : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : `${Math.floor(s / 86400)} d ago`),
    count: (n) => (n === 0 ? "no session" : n === 1 ? "1 session" : `${n} sessions`),
    background: (n) => (n === 1 ? "1 background task" : `${n} background tasks`),
    connectedAgo: (ago) => `connected ${ago}`,
    seenAgo: (ago) => `seen ${ago}`,
    act: {
      connected: (a) => `Connected${a.version ? ` (Studio ${a.version})` : ""}`,
      disconnected: () => "Disconnected",
      session_opened: (a) => `Session '${a.name}' opened${a.project ? ` (${a.project})` : ""}`,
      session_closed: (a) => `Session '${a.name}' closed`,
      turn_finished: (a) => `'${a.name}' finished its turn`,
      waiting: (a) => `'${a.name}' is waiting for someone at the Mac`,
      command: (a) => (a.error ? `${a.command}: ${a.error}` : `${a.command} (${a.seconds} s)`),
    },
  },
}

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])

const STYLE = `
  :host { display: block; background: var(--primary-background-color); min-height: 100vh; color: var(--primary-text-color); font-family: var(--paper-font-body1_-_font-family, Roboto, sans-serif); }
  .toolbar { display: flex; align-items: center; height: var(--header-height, 56px); padding: 0 12px; gap: 8px; background: var(--app-header-background-color, var(--primary-color)); color: var(--app-header-text-color, #fff); font-size: 20px; position: sticky; top: 0; z-index: 2; }
  .toolbar .title { margin-left: 4px; }
  .wrap { max-width: 1100px; margin: 0 auto; padding: 16px; display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); align-items: start; }
  .card { background: var(--card-background-color, #fff); border-radius: var(--ha-card-border-radius, 12px); box-shadow: var(--ha-card-box-shadow, none); border: 1px solid var(--divider-color); padding: 16px; min-width: 0; }
  .wide { grid-column: 1 / -1; }
  h2 { font-size: 16px; font-weight: 500; margin: 0 0 12px; }
  .muted { color: var(--secondary-text-color); font-size: 13px; }
  .status { display: flex; align-items: center; gap: 14px; }
  .dot { width: 14px; height: 14px; border-radius: 50%; flex: none; background: var(--disabled-text-color, #999); }
  .dot.on { background: var(--success-color, #43a047); box-shadow: 0 0 0 4px color-mix(in srgb, var(--success-color, #43a047) 25%, transparent); }
  .dot.off { background: var(--error-color, #db4437); }
  .big { font-size: 22px; font-weight: 500; }
  .studio + .studio { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--divider-color); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .chip { font-size: 12px; padding: 2px 8px; border-radius: 10px; background: var(--secondary-background-color); color: var(--secondary-text-color); white-space: nowrap; }
  .session { padding: 10px 0; border-top: 1px solid var(--divider-color); }
  .session:first-of-type { border-top: none; padding-top: 0; }
  .row { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .name { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .state { font-size: 12px; padding: 2px 8px; border-radius: 10px; white-space: nowrap; margin-left: auto; }
  .state.working { background: color-mix(in srgb, var(--info-color, #039be5) 18%, transparent); color: var(--info-color, #039be5); }
  .state.waiting { background: color-mix(in srgb, var(--warning-color, #ffa600) 22%, transparent); color: var(--warning-color, #ffa600); }
  .state.idle { background: var(--secondary-background-color); color: var(--secondary-text-color); }
  .state.unknown { background: var(--secondary-background-color); color: var(--disabled-text-color, #999); }
  .msg { margin-top: 6px; font-size: 13px; color: var(--secondary-text-color); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-wrap; word-break: break-word; }
  .act { display: grid; grid-template-columns: auto 1fr; gap: 4px 10px; font-size: 13px; }
  .act .t { color: var(--secondary-text-color); white-space: nowrap; }
  .act .bad { color: var(--error-color, #db4437); }
  button { font: inherit; font-size: 14px; color: var(--primary-color); background: none; border: 1px solid var(--divider-color); border-radius: 8px; padding: 6px 12px; cursor: pointer; }
  button:hover { background: var(--secondary-background-color); }
  .page { padding: 6px 0; border-top: 1px solid var(--divider-color); font-size: 13px; min-width: 0; }
  .page:first-child { border-top: none; }
  .page .url { color: var(--secondary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  img.shot { width: 100%; border-radius: 8px; border: 1px solid var(--divider-color); display: block; margin-bottom: 10px; }
  .qa { font-size: 13px; white-space: pre-wrap; word-break: break-word; }
  .qa b { font-weight: 500; }
  .err { color: var(--error-color, #db4437); font-size: 13px; }
`

class ZyvroPanel extends HTMLElement {
  constructor() {
    super()
    this.attachShadow({ mode: "open" })
    this._state = null
    this._views = null
    this._viewsError = ""
    this._images = new Map() // media_id -> url signée
    this._unsub = null
  }

  set hass(hass) {
    const first = !this._hass
    this._hass = hass
    if (this._menu) {
      this._menu.hass = hass
    }
    if (first) {
      this._subscribe()
      this._render()
    }
  }

  set narrow(narrow) {
    this._narrow = narrow
    if (this._menu) this._menu.narrow = narrow
  }

  set panel(panel) {
    this._panel = panel
  }

  connectedCallback() {
    // L'heure relative (« il y a 3 min ») avance sans nouvel état.
    this._tick = setInterval(() => this._render(), 30000)
    if (this._hass && !this._unsub) this._subscribe()
  }

  disconnectedCallback() {
    clearInterval(this._tick)
    const unsub = this._unsub
    this._unsub = null
    if (unsub) unsub.then((fn) => fn()).catch(() => {})
  }

  get t() {
    const lang = (this._hass?.locale?.language || this._hass?.language || "en").slice(0, 2)
    return TEXT[lang] || TEXT.en
  }

  _subscribe() {
    if (this._unsub || !this._hass) return
    this._unsub = this._hass.connection.subscribeMessage(
      (state) => {
        this._state = state
        this._resolveImage()
        this._render()
      },
      { type: "zyvro/panel/subscribe" }
    )
    this._unsub.catch((err) => {
      this._unsub = null
      this._state = { configured: false, error: err?.message || String(err) }
      this._render()
    })
  }

  // Une image de `look` est dans le dossier média de Home Assistant, qui
  // demande une adresse signée : on la résout une fois par image.
  async _resolveImage() {
    const image = this._state?.last_image
    if (!image?.media_id || this._images.has(image.media_id)) return
    this._images.set(image.media_id, "")
    try {
      const res = await this._hass.callWS({ type: "media_source/resolve_media", media_content_id: image.media_id })
      this._images.set(image.media_id, this._hass.hassUrl(res.url))
      this._render()
    } catch {
      // L'image a été remplacée (on n'en garde que cinq) : rien à montrer.
    }
  }

  async _loadViews(studioId) {
    this._viewsError = ""
    try {
      const res = await this._hass.callWS({ type: "zyvro/panel/browser", ...(studioId ? { studio_id: studioId } : {}) })
      this._views = res?.views || []
    } catch (err) {
      this._views = null
      this._viewsError = err?.message || String(err)
    }
    this._render()
  }

  _ago(seconds) {
    if (!seconds) return ""
    return this.t.ago(Math.max(0, Math.round(Date.now() / 1000 - seconds)))
  }

  _agoIso(iso) {
    const ms = iso ? Date.parse(iso) : NaN
    return Number.isNaN(ms) ? "" : this._ago(ms / 1000)
  }

  _render() {
    const t = this.t
    const root = this.shadowRoot
    if (!root.querySelector(".toolbar")) {
      root.innerHTML = `<style>${STYLE}</style><div class="toolbar"><span class="menu"></span><span class="title">${esc(t.title)}</span></div><div class="wrap"></div>`
      // Le bouton du menu latéral de Home Assistant, pour l'ouvrir sur mobile.
      this._menu = document.createElement("ha-menu-button")
      this._menu.hass = this._hass
      this._menu.narrow = this._narrow
      root.querySelector(".menu").appendChild(this._menu)
    }
    const wrap = root.querySelector(".wrap")
    const s = this._state
    if (!s) {
      wrap.innerHTML = ""
      return
    }
    if (!s.configured) {
      wrap.innerHTML = `<div class="card wide"><div class="err">${esc(s.error || t.notConfigured)}</div></div>`
      return
    }
    const studios = s.studios || []
    const online = studios.filter((st) => st.connected)
    wrap.innerHTML = [
      this._statusCard(studios, online),
      this._sessionsCard(online),
      this._browserCard(online),
      this._imageCard(s.last_image),
      this._activityCard(s.activity || []),
    ].join("")
    for (const btn of wrap.querySelectorAll("button[data-views]")) {
      btn.addEventListener("click", () => this._loadViews(btn.dataset.views))
    }
  }

  _statusCard(studios, online) {
    const t = this.t
    const vision = `<div class="muted" style="margin-top:12px">${esc(t.vision)} : ${esc(this._state.vision_entity || t.visionAuto)}</div>`
    if (studios.length === 0) {
      return `<div class="card wide"><div class="status"><span class="dot"></span><div><div class="big">${esc(t.none)}</div><div class="muted">${esc(t.noneHelp)}</div></div></div>${vision}</div>`
    }
    const rows = studios
      .map((st) => {
        const when = st.connected ? t.connectedAgo(this._ago(st.since)) : t.seenAgo(this._ago(st.since))
        const projects = (st.projects || []).map((p) => `<span class="chip">${esc(p)}</span>`).join("")
        return `<div class="studio"><div class="status"><span class="dot ${st.connected ? "on" : "off"}"></span><div style="min-width:0">
          <div class="big">${esc(st.connected ? t.connected : t.disconnected)} · ${esc(st.name)}</div>
          <div class="muted">${esc([st.version && `Studio ${st.version}`, when, st.connected && t.count(st.sessions.length)].filter(Boolean).join(" · "))}</div>
          ${projects ? `<div class="chips">${projects}</div>` : ""}
        </div></div></div>`
      })
      .join("")
    const help = online.length === 0 ? `<div class="muted" style="margin-top:10px">${esc(t.noneHelp)}</div>` : ""
    return `<div class="card wide">${rows}${help}${vision}</div>`
  }

  _sessionsCard(online) {
    const t = this.t
    const many = online.length > 1
    const sessions = online.flatMap((st) => st.sessions.map((se) => ({ ...se, studio: st.name })))
    const body = sessions.length
      ? sessions
          .map(
            (se) => `<div class="session">
          <div class="row"><span class="name">${esc(se.name)}</span><span class="state ${esc(se.state)}">${esc(t.states[se.state] || se.state)}</span></div>
          <div class="muted">${esc([se.project, se.harness + (se.model ? ` · ${se.model}` : ""), se.background_tasks > 0 && t.background(se.background_tasks), many && se.studio, this._agoIso(se.updated_at)].filter(Boolean).join(" · "))}</div>
          ${se.last_agent_message ? `<div class="msg">${esc(se.last_agent_message)}</div>` : ""}
        </div>`
          )
          .join("")
      : `<div class="muted">${esc(t.noSessions)}</div>`
    return `<div class="card"><h2>${esc(t.sessions)}</h2>${body}</div>`
  }

  _browserCard(online) {
    const t = this.t
    if (online.length === 0) return ""
    const buttons = online
      .map((st) => `<button data-views="${esc(st.id)}">${esc(this._views ? t.browserReload : t.browserLoad)}${online.length > 1 ? ` · ${esc(st.name)}` : ""}</button>`)
      .join(" ")
    let list = ""
    if (this._viewsError) list = `<div class="err" style="margin-top:10px">${esc(this._viewsError)}</div>`
    else if (this._views) {
      list = this._views.length
        ? `<div style="margin-top:10px">${this._views
            .map(
              (v) => `<div class="page"><div class="row"><span class="name">${esc(v.title || v.url || v.view)}</span>
              ${v.headless ? `<span class="chip">${esc(t.headless)}</span>` : ""}${v.active ? `<span class="chip">${esc(t.active)}</span>` : ""}</div>
              <div class="url">${esc(v.view)} · ${esc(v.url)}${v.project ? ` · ${esc(v.project)}` : ""}</div></div>`
            )
            .join("")}</div>`
        : `<div class="muted" style="margin-top:10px">${esc(t.browserEmpty)}</div>`
    }
    return `<div class="card"><h2>${esc(t.browser)}</h2>${buttons}${list}</div>`
  }

  _imageCard(image) {
    const t = this.t
    if (!image) return `<div class="card"><h2>${esc(t.image)}</h2><div class="muted">${esc(t.noImage)}</div></div>`
    const src = image.media_id ? this._images.get(image.media_id) : image.url
    const pic = src ? `<img class="shot" src="${esc(src)}" alt="">` : ""
    const qa = image.answer
      ? `<div class="qa"><b>${esc(t.question)} :</b> ${esc(image.question)}\n<b>${esc(t.answer)} :</b> ${esc(image.answer)}</div>`
      : ""
    return `<div class="card"><h2>${esc(t.image)}</h2>${pic}<div class="muted" style="margin-bottom:6px">${esc([image.page, this._ago(image.at)].filter(Boolean).join(" · "))}</div>${qa}</div>`
  }

  _activityCard(activity) {
    const t = this.t
    const many = new Set(activity.map((a) => a.studio).filter(Boolean)).size > 1
    const body = activity.length
      ? `<div class="act">${activity
          .slice(0, 25)
          .map((a) => {
            const say = t.act[a.kind]
            const text = (many ? `${a.studio} · ` : "") + (say ? say(a) : a.kind)
            return `<span class="t">${esc(this._ago(a.at))}</span><span class="${a.ok ? "" : "bad"}">${esc(text)}</span>`
          })
          .join("")}</div>`
      : `<div class="muted">${esc(t.noActivity)}</div>`
    return `<div class="card wide"><h2>${esc(t.activity)}</h2>${body}</div>`
  }
}

if (!customElements.get("zyvro-panel")) customElements.define("zyvro-panel", ZyvroPanel)
