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
    subtitle: "Studio dans la maison",
    macs: (n) => `${n} Mac connectés`,
    shortcut: "⌘/Ctrl + Entrée pour envoyer",
    remove: "Retirer",
    more: "Tous",
    live: "en direct",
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
    placeholder: "Une consigne pour cet agent…",
    send: "Envoyer",
    sending: "Envoi…",
    attach: "Fichiers",
    sent: "Envoyé",
    waitingNoPrompt: "Cette session attend une réponse sur le Mac : réponds-y là-bas d'abord.",
    newAgent: "Nouvel agent",
    project: "Projet",
    loadProjects: "Charger les projets",
    harness: "Harnais",
    harnessDefault: "celui de Studio",
    firstPrompt: "Première consigne (facultatif)…",
    start: "Lancer",
    started: (n) => `Agent lancé${n ? ` : ${n}` : ""}`,
    recent: "récent",
    entities: "Entités",
    noEntities: "Aucune entité Zyvro.",
    tooBig: "Trop lourd : 20 Mo par fichier, 40 Mo en tout, 10 fichiers.",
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
    subtitle: "Studio at home",
    macs: (n) => `${n} Macs connected`,
    shortcut: "⌘/Ctrl + Enter to send",
    remove: "Remove",
    more: "All",
    live: "live",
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
    placeholder: "An instruction for this agent…",
    send: "Send",
    sending: "Sending…",
    attach: "Files",
    sent: "Sent",
    waitingNoPrompt: "This session is waiting for an answer on the Mac: answer it there first.",
    newAgent: "New agent",
    project: "Project",
    loadProjects: "Load projects",
    harness: "Harness",
    harnessDefault: "Studio's default",
    firstPrompt: "First instruction (optional)…",
    start: "Start",
    started: (n) => `Agent started${n ? `: ${n}` : ""}`,
    recent: "recent",
    entities: "Entities",
    noEntities: "No Zyvro entity.",
    tooBig: "Too large: 20 MB per file, 40 MB in all, 10 files.",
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

// L'habillage de Zyvro, celui de Studio et de zyv.ro (globals.css du site) :
// toile presque noire, cartes graphite, accent indigo, le dégradé cyan → violet
// du « o » du logo pour ce qui vit. Le panneau ne suit volontairement pas le
// thème de Home Assistant : c'est la fenêtre de Zyvro dans la maison, elle doit
// se reconnaître au premier coup d'œil.
const STYLE = `
  :host {
    --bg: 240 7% 5%; --fg: 0 0% 96%; --card: 240 6% 9%; --raised: 240 5% 12%;
    --muted: 240 5% 58%; --border: 240 5% 16%; --input: 240 5% 18%;
    --primary: 243 75% 59%; --ok: 152 62% 48%; --warn: 38 92% 55%; --bad: 0 70% 58%;
    --brand: linear-gradient(135deg, #22d3ee 0%, #3b82f6 50%, #8b5cf6 100%);
    display: block; min-height: 100vh; background: hsl(var(--bg)); color: hsl(var(--fg));
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    font-size: 14px; line-height: 1.45; -webkit-font-smoothing: antialiased;
    background-image: radial-gradient(900px 420px at 12% -10%, rgba(59,130,246,.10), transparent 60%), radial-gradient(700px 380px at 95% -5%, rgba(139,92,246,.10), transparent 60%);
    background-repeat: no-repeat;
  }
  * { box-sizing: border-box; }
  svg.i { width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

  .top { position: sticky; top: 0; z-index: 5; height: 56px; display: flex; align-items: center; gap: 10px; padding: 0 20px 0 8px;
    background: hsl(var(--bg) / .78); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-bottom: 1px solid rgba(255,255,255,.06); }
  .top .menu { color: hsl(var(--fg)); --mdc-icon-button-size: 40px; }
  .top img { height: 24px; width: auto; margin-left: 8px; display: block; }
  .top .sub { color: hsl(var(--muted)); font-size: 13px; padding-left: 12px; margin-left: 2px; border-left: 1px solid hsl(var(--border)); }
  .top .grow { flex: 1; }

  .wrap { max-width: 1240px; margin: 0 auto; padding: 24px 20px 48px; display: grid; gap: 20px; }
  .cols { display: grid; gap: 20px; grid-template-columns: minmax(0, 1fr) 380px; align-items: start; }
  .col { display: grid; gap: 20px; min-width: 0; }
  @media (max-width: 980px) { .cols { grid-template-columns: minmax(0, 1fr); } }

  .card { background: hsl(var(--card) / .92); border: 1px solid rgba(255,255,255,.07); border-radius: 14px; padding: 18px; min-width: 0;
    box-shadow: 0 8px 32px rgba(0,0,0,.35); }
  .head { display: flex; align-items: center; gap: 10px; margin: 0 0 14px; }
  .head h2 { margin: 0; font-size: 13px; font-weight: 600; letter-spacing: .02em; color: hsl(var(--fg)); }
  .head .ico { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; background: hsl(var(--raised)); border: 1px solid hsl(var(--border)); color: hsl(var(--muted)); }
  .head .count { font-size: 12px; color: hsl(var(--muted)); background: hsl(var(--raised)); border: 1px solid hsl(var(--border)); border-radius: 999px; padding: 0 8px; }
  .head .grow { flex: 1; }
  .section { display: flex; align-items: center; gap: 10px; margin: 4px 2px -6px; }
  .section h2 { margin: 0; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; color: hsl(var(--muted)); }
  .section .count { font-size: 12px; color: hsl(var(--muted)); }

  .muted { color: hsl(var(--muted)); font-size: 13px; }
  .empty { border: 1px dashed hsl(var(--border)); border-radius: 12px; padding: 22px; text-align: center; color: hsl(var(--muted)); font-size: 13px; }
  .err { color: hsl(var(--bad)); font-size: 13px; }
  .ok { color: hsl(var(--ok)); font-size: 13px; }
  .note { font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  /* Le Mac : la carte d'en-tête. */
  .mac { display: flex; align-items: center; gap: 16px; min-width: 0; }
  .mac + .mac { margin-top: 16px; padding-top: 16px; border-top: 1px solid hsl(var(--border)); }
  .badge { position: relative; width: 48px; height: 48px; border-radius: 14px; flex: none; display: grid; place-items: center; color: #fff; background: hsl(var(--raised)); border: 1px solid hsl(var(--border)); }
  .badge.on { background: var(--brand); border-color: transparent; box-shadow: 0 6px 24px rgba(59,130,246,.35); }
  .badge svg.i { width: 22px; height: 22px; }
  .mac .info { min-width: 0; flex: 1; }
  .mac .name { font-size: 18px; font-weight: 600; letter-spacing: -.01em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; color: hsl(var(--muted)); font-size: 12.5px; min-width: 0; }
  .meta > span + span::before { content: "·"; margin-right: 8px; opacity: .6; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .chip { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; padding: 3px 9px; border-radius: 999px; background: hsl(var(--raised)); border: 1px solid hsl(var(--border)); color: hsl(var(--muted)); white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
  .chip svg.i { width: 12px; height: 12px; }

  .pill { display: inline-flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 500; padding: 4px 10px; border-radius: 999px; white-space: nowrap; border: 1px solid transparent; }
  .pill .d { width: 7px; height: 7px; border-radius: 50%; background: currentColor; flex: none; }
  .pill.on { color: hsl(var(--ok)); background: hsl(var(--ok) / .10); border-color: hsl(var(--ok) / .25); }
  .pill.on .d { box-shadow: 0 0 0 3px hsl(var(--ok) / .2); }
  .pill.off { color: hsl(var(--muted)); background: hsl(var(--raised)); border-color: hsl(var(--border)); }
  .pill.working { color: hsl(243 90% 76%); background: hsl(var(--primary) / .14); border-color: hsl(var(--primary) / .35); }
  .pill.working .d { animation: pulse 1.4s ease-in-out infinite; }
  .pill.waiting { color: hsl(var(--warn)); background: hsl(var(--warn) / .10); border-color: hsl(var(--warn) / .30); }
  .pill.idle, .pill.unknown { color: hsl(var(--muted)); background: hsl(var(--raised)); border-color: hsl(var(--border)); }
  @keyframes pulse { 0%, 100% { box-shadow: 0 0 0 0 hsl(var(--primary) / .7); } 50% { box-shadow: 0 0 0 5px hsl(var(--primary) / 0); } }

  /* Une session : une carte par agent, comme dans Studio. */
  .session { padding: 16px; }
  .session.working { border-color: hsl(var(--primary) / .35); }
  .session.waiting { border-color: hsl(var(--warn) / .35); }
  .srow { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .avatar { width: 36px; height: 36px; border-radius: 10px; flex: none; display: grid; place-items: center; font-weight: 700; font-size: 15px; color: #fff; text-transform: uppercase; }
  .srow .info { min-width: 0; flex: 1; }
  .srow .title { font-weight: 600; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .msg { margin-top: 12px; padding: 10px 12px; border-radius: 10px; background: rgba(255,255,255,.025); border: 1px solid hsl(var(--border)); font-size: 13px; color: hsl(0 0% 82%);
    display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-wrap; word-break: break-word; }
  .wait { margin-top: 12px; display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: 10px; font-size: 13px;
    color: hsl(var(--warn)); background: hsl(var(--warn) / .08); border: 1px solid hsl(var(--warn) / .25); }

  /* Le champ de consigne : une boîte, la barre d'outils dedans. */
  .compose { margin-top: 12px; border-radius: 12px; background: hsl(var(--bg) / .6); border: 1px solid hsl(var(--input)); transition: border-color .15s, box-shadow .15s; }
  .compose:focus-within { border-color: hsl(var(--primary) / .7); box-shadow: 0 0 0 3px hsl(var(--primary) / .18); }
  .compose textarea { display: block; width: 100%; min-height: 44px; max-height: 260px; resize: vertical; border: 0; outline: 0; background: transparent; color: hsl(var(--fg)); font: inherit; font-size: 14px; padding: 12px 14px 6px; }
  .compose textarea::placeholder { color: hsl(var(--muted) / .8); }
  .compose .chips { margin: 0; padding: 4px 10px 0; }
  .chip.file { cursor: pointer; color: hsl(var(--fg)); }
  .chip.file:hover { border-color: hsl(var(--bad) / .5); color: hsl(var(--bad)); }
  .bar { display: flex; align-items: center; gap: 8px; padding: 6px 8px 8px; min-width: 0; }
  .bar .grow { flex: 1; min-width: 0; }
  .kbd { font-size: 11px; color: hsl(var(--muted) / .8); white-space: nowrap; }

  button { font: inherit; font-size: 13px; font-weight: 500; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; border-radius: 9px; padding: 7px 12px;
    color: hsl(var(--fg)); background: hsl(var(--raised)); border: 1px solid hsl(var(--border)); transition: background .15s, border-color .15s, opacity .15s; }
  button:hover { background: hsl(240 5% 16%); border-color: hsl(240 5% 22%); }
  button.ghost { background: transparent; border-color: transparent; color: hsl(var(--muted)); padding: 7px 9px; }
  button.ghost:hover { background: rgba(255,255,255,.05); color: hsl(var(--fg)); }
  button.primary { color: #fff; background: hsl(var(--primary)); border-color: hsl(var(--primary)); box-shadow: 0 4px 14px hsl(var(--primary) / .35); }
  button.primary:hover { background: hsl(243 75% 64%); }
  button[disabled] { opacity: .45; cursor: default; box-shadow: none; }
  button.wide { width: 100%; justify-content: center; }
  input[type=file] { display: none; }

  label.field { display: grid; gap: 6px; font-size: 12px; color: hsl(var(--muted)); }
  .fields { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .fields .full { grid-column: 1 / -1; }
  .pick { display: flex; gap: 8px; }
  select { appearance: none; -webkit-appearance: none; width: 100%; min-width: 0; font: inherit; font-size: 13.5px; color: hsl(var(--fg)); background-color: hsl(var(--bg) / .6);
    border: 1px solid hsl(var(--input)); border-radius: 9px; padding: 8px 32px 8px 11px; cursor: pointer; outline: 0;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%238e8e99' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 10px center; }
  select:focus { border-color: hsl(var(--primary) / .7); box-shadow: 0 0 0 3px hsl(var(--primary) / .18); }
  option { background: hsl(var(--card)); color: hsl(var(--fg)); }

  /* Listes : entités, pages, activité. */
  .list { display: grid; }
  .item { display: flex; align-items: center; gap: 10px; padding: 9px 2px; border-top: 1px solid hsl(var(--border)); min-width: 0; font-size: 13px; }
  .item:first-child { border-top: 0; padding-top: 2px; }
  .item .grow { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .item .sub { display: block; color: hsl(var(--muted)); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .val { font-size: 12px; font-weight: 500; font-variant-numeric: tabular-nums; padding: 2px 9px; border-radius: 7px; background: hsl(var(--raised)); border: 1px solid hsl(var(--border)); white-space: nowrap; max-width: 45%; overflow: hidden; text-overflow: ellipsis; }
  .val.flash { animation: flash 1.4s ease-out; }
  @keyframes flash { from { background: hsl(var(--primary) / .45); border-color: hsl(var(--primary)); color: #fff; } }
  .tiny { width: 7px; height: 7px; border-radius: 50%; flex: none; background: hsl(var(--muted) / .6); }
  .tiny.live { background: hsl(var(--ok)); }

  .timeline { display: grid; }
  .ev { display: grid; grid-template-columns: 14px 1fr auto; gap: 12px; align-items: start; font-size: 13px; padding: 7px 0; position: relative; }
  .ev::before { content: ""; position: absolute; left: 6px; top: 22px; bottom: -8px; width: 1px; background: hsl(var(--border)); }
  .ev:last-child::before { display: none; }
  .ev .d { width: 13px; height: 13px; border-radius: 50%; margin-top: 3px; background: hsl(var(--card)); border: 2px solid hsl(var(--primary) / .8); }
  .ev.bad .d { border-color: hsl(var(--bad)); }
  .ev.bad .txt { color: hsl(var(--bad)); }
  .ev .t { color: hsl(var(--muted)); font-size: 12px; white-space: nowrap; }
  .ev .txt { min-width: 0; word-break: break-word; }

  img.shot { width: 100%; border-radius: 10px; border: 1px solid hsl(var(--border)); display: block; margin-bottom: 12px; }
  .qa { font-size: 13px; white-space: pre-wrap; word-break: break-word; display: grid; gap: 8px; }
  .qa b { font-weight: 600; color: hsl(var(--muted)); font-size: 11px; text-transform: uppercase; letter-spacing: .06em; display: block; margin-bottom: 2px; }
`

// Les icônes, tracées comme celles de Studio (lucide).
const PATHS = {
  laptop: '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
  terminal: '<path d="M12 19h8"/><path d="m4 17 6-6-6-6"/>',
  sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
  clip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  send: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  hand: '<path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
}
const icon = (name) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`

// Une couleur par harnais, pour reconnaître un agent sans lire son nom.
const HUES = { claude: 18, codex: 160, gemini: 217, qwen: 262, mimo: 330, copilot: 200, opencode: 45, aider: 120, grok: 0, cursor: 240 }
const avatarStyle = (harness) => {
  const h = HUES[harness] ?? [...String(harness || "?")].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7)
  return `background: linear-gradient(135deg, hsl(${h} 70% 58%), hsl(${(h + 40) % 360} 65% 45%))`
}

const LOGO = new URL("./logo.png", import.meta.url).href

// Les harnais que Studio sait lancer (ceux de l'API LLM).
const HARNESSES = ["claude", "codex", "qwen", "mimo", "gemini", "copilot", "opencode", "aider", "amp", "crush", "iflow", "auggie", "kilo", "cline", "qoder", "continue", "grok", "cursor", "goose", "droid", "openhands"]
const MAX_FILE = 20 * 1024 * 1024
const MAX_TOTAL = 40 * 1024 * 1024

class ZyvroPanel extends HTMLElement {
  constructor() {
    super()
    this.attachShadow({ mode: "open" })
    this._state = null
    this._views = null
    this._viewsError = ""
    this._images = new Map() // media_id -> url signée
    this._unsub = null
    // Ce que la personne écrit ne doit pas disparaître quand un nouvel état
    // redessine le panneau (une session voisine qui finit son tour) : les
    // brouillons, les fichiers choisis et l'état d'envoi vivent ici, pas dans
    // le DOM. Clé : l'id de la session, ou "new" pour le nouvel agent.
    this._drafts = new Map()
    this._files = new Map()
    this._sending = new Set()
    this._notes = new Map() // clé -> { ok, text }
    this._projects = null
    this._newProject = ""
    this._newHarness = ""
    this._entitySig = ""
    this._entityValues = new Map()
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
      return
    }
    // `hass` change à chaque état de la maison : on ne redessine que si une
    // entité Zyvro a bougé.
    const sig = this._zyvroEntities()
      .map((e) => `${e.entity_id}=${e.state}`)
      .join("|")
    if (sig !== this._entitySig) this._render()
  }

  _zyvroEntities() {
    const hass = this._hass
    if (!hass) return []
    const reg = hass.entities || {}
    return Object.values(hass.states)
      .filter((st) => reg[st.entity_id]?.platform === "zyvro")
      .sort((a, b) => a.entity_id.localeCompare(b.entity_id))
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
    if (!root.querySelector(".top")) {
      root.innerHTML = `<style>${STYLE}</style><header class="top"><span class="menu"></span><img src="${esc(LOGO)}" alt="Zyvro"><span class="sub">${esc(t.subtitle)}</span><span class="grow"></span><span class="summary"></span></header><div class="wrap"></div>`
      // Le bouton du menu latéral de Home Assistant, pour l'ouvrir sur mobile.
      this._menu = document.createElement("ha-menu-button")
      this._menu.hass = this._hass
      this._menu.narrow = this._narrow
      root.querySelector(".menu").appendChild(this._menu)
    }
    const wrap = root.querySelector(".wrap")
    const summary = root.querySelector(".summary")
    const s = this._state
    if (!s) {
      wrap.innerHTML = ""
      summary.innerHTML = ""
      return
    }
    if (!s.configured) {
      summary.innerHTML = ""
      wrap.innerHTML = `<div class="card"><div class="err">${esc(s.error || t.notConfigured)}</div></div>`
      return
    }
    const studios = s.studios || []
    const online = studios.filter((st) => st.connected)
    summary.innerHTML = online.length
      ? `<span class="pill on"><span class="d"></span>${esc(online.length === 1 ? online[0].name : t.macs(online.length))}</span>`
      : `<span class="pill off"><span class="d"></span>${esc(t.none)}</span>`
    // Le champ où l'on écrit garde le curseur à travers le redessin.
    const active = root.activeElement
    const focusKey = active?.dataset?.draft ?? null
    const selection = focusKey !== null ? [active.selectionStart, active.selectionEnd] : null
    wrap.innerHTML = `
      ${this._statusCard(studios, online)}
      <div class="cols">
        <div class="col">${this._sessionsCard(online)}${this._activityCard(s.activity || [])}</div>
        <div class="col">${this._newAgentCard(online)}${this._entitiesCard(online)}${this._browserCard(online)}${this._imageCard(s.last_image)}</div>
      </div>`
    for (const btn of wrap.querySelectorAll("button[data-views]")) {
      btn.addEventListener("click", () => this._loadViews(btn.dataset.views))
    }
    this._wire(wrap, online)
    if (focusKey !== null) {
      const el = wrap.querySelector(`[data-draft="${CSS.escape(focusKey)}"]`)
      if (el) {
        el.focus()
        if (selection) el.setSelectionRange(selection[0], selection[1])
      }
    }
  }

  _wire(wrap, online) {
    for (const area of wrap.querySelectorAll("textarea[data-draft]")) {
      area.addEventListener("input", () => this._drafts.set(area.dataset.draft, area.value))
      area.addEventListener("keydown", (ev) => {
        // ⌘/Ctrl + Entrée envoie ; Entrée seule fait un saut de ligne.
        if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) {
          ev.preventDefault()
          this._send(area.dataset.draft, online)
        }
      })
    }
    for (const input of wrap.querySelectorAll("input[type=file][data-files]")) {
      input.addEventListener("change", () => {
        const key = input.dataset.files
        const list = [...(this._files.get(key) || []), ...input.files]
        this._files.set(key, list)
        this._notes.delete(key)
        this._render()
      })
    }
    for (const btn of wrap.querySelectorAll("button[data-pick]")) {
      btn.addEventListener("click", () => wrap.querySelector(`input[data-files="${CSS.escape(btn.dataset.pick)}"]`)?.click())
    }
    for (const chip of wrap.querySelectorAll(".chip.file[data-key]")) {
      chip.addEventListener("click", () => {
        const list = [...(this._files.get(chip.dataset.key) || [])]
        list.splice(Number(chip.dataset.index), 1)
        this._files.set(chip.dataset.key, list)
        this._render()
      })
    }
    for (const btn of wrap.querySelectorAll("button[data-send]")) {
      btn.addEventListener("click", () => this._send(btn.dataset.send, online))
    }
    wrap.querySelector("button[data-projects]")?.addEventListener("click", () => this._loadProjects(online))
    const project = wrap.querySelector("select[data-new-project]")
    project?.addEventListener("change", () => (this._newProject = project.value))
    const harness = wrap.querySelector("select[data-new-harness]")
    harness?.addEventListener("change", () => (this._newHarness = harness.value))
  }

  async _loadProjects(online) {
    try {
      const res = await this._hass.callWS({ type: "zyvro/panel/projects", ...(online[0] ? { studio_id: online[0].id } : {}) })
      const open = (res?.open || []).map((p) => ({ ...p, recent: false }))
      const recent = (res?.recent || []).map((p) => ({ ...p, recent: true }))
      this._projects = [...open, ...recent]
      this._notes.delete("new")
    } catch (err) {
      this._notes.set("new", { ok: false, text: err?.message || String(err) })
    }
    this._render()
  }

  // Envoyer : une consigne à une session (clé = son id) ou un nouvel agent
  // (clé "new"). En multipart vers la route HTTP de l'intégration — le
  // websocket de Home Assistant refuse les messages de plus de 4 Mo.
  async _send(key, online) {
    if (this._sending.has(key)) return
    const t = this.t
    const text = (this._drafts.get(key) || "").trim()
    const files = this._files.get(key) || []
    const total = files.reduce((n, f) => n + f.size, 0)
    if (files.length > 10 || total > MAX_TOTAL || files.some((f) => f.size > MAX_FILE)) {
      this._notes.set(key, { ok: false, text: t.tooBig })
      this._render()
      return
    }
    const form = new FormData()
    if (key === "new") {
      const project = this._newProject || this._projects?.[0]?.path || online[0]?.projects?.[0] || ""
      form.append("action", "start")
      form.append("project", project)
      if (this._newHarness) form.append("harness", this._newHarness)
      if (online[0]) form.append("studio_id", online[0].id)
    } else {
      if (!text && files.length === 0) return
      const studio = online.find((st) => st.sessions.some((se) => se.session_id === key))
      form.append("action", "prompt")
      form.append("session_id", key)
      if (studio) form.append("studio_id", studio.id)
    }
    form.append("text", text)
    for (const file of files) form.append("files", file, file.name)
    this._sending.add(key)
    this._notes.delete(key)
    this._render()
    try {
      const res = await this._hass.fetchWithAuth("/api/zyvro/panel/send", { method: "POST", body: form })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`)
      this._drafts.delete(key)
      this._files.delete(key)
      const result = body.result || {}
      this._notes.set(key, { ok: true, text: key === "new" ? t.started(result.name) : t.sent })
    } catch (err) {
      this._notes.set(key, { ok: false, text: err?.message || String(err) })
    } finally {
      this._sending.delete(key)
      this._render()
    }
  }

  _composer(key, placeholder, sendLabel, disabled) {
    const t = this.t
    const files = this._files.get(key) || []
    const sending = this._sending.has(key)
    const note = this._notes.get(key)
    const chips = files.map((f, i) => `<span class="chip file" data-key="${esc(key)}" data-index="${i}" title="${esc(t.remove)}">${icon("clip")}${esc(f.name)}${icon("x")}</span>`).join("")
    const status = note
      ? `<span class="note ${note.ok ? "ok" : "err"}">${esc(note.text)}</span>`
      : `<span class="kbd">${esc(t.shortcut)}</span>`
    return `<div class="compose">
      <textarea rows="2" data-draft="${esc(key)}" placeholder="${esc(placeholder)}" ${disabled ? "disabled" : ""}>${esc(this._drafts.get(key) || "")}</textarea>
      ${chips ? `<div class="chips">${chips}</div>` : ""}
      <div class="bar">
        <input type="file" multiple data-files="${esc(key)}">
        <button class="ghost" data-pick="${esc(key)}" title="${esc(t.attach)}" ${disabled || sending ? "disabled" : ""}>${icon("clip")}${esc(t.attach)}</button>
        <span class="grow">${status}</span>
        <button class="primary" data-send="${esc(key)}" ${disabled || sending ? "disabled" : ""}>${esc(sending ? t.sending : sendLabel)}${sending ? "" : icon("send")}</button>
      </div>
    </div>`
  }

  _head(iconName, title, extra = "") {
    return `<div class="head"><span class="ico">${icon(iconName)}</span><h2>${esc(title)}</h2><span class="grow"></span>${extra}</div>`
  }

  _newAgentCard(online) {
    const t = this.t
    if (online.length === 0) return ""
    const projects = this._projects
    const options = projects
      ? projects.map((p) => `<option value="${esc(p.path)}" ${p.path === this._newProject ? "selected" : ""}>${esc(p.name || p.path)}${p.recent ? ` · ${esc(t.recent)}` : ""}</option>`).join("")
      : (online[0].projects || []).map((p) => `<option value="${esc(p)}" ${p === this._newProject ? "selected" : ""}>${esc(p)}</option>`).join("")
    const harnesses = [`<option value="">${esc(t.harnessDefault)}</option>`, ...HARNESSES.map((h) => `<option value="${h}" ${h === this._newHarness ? "selected" : ""}>${h}</option>`)].join("")
    return `<div class="card">${this._head("sparkles", t.newAgent)}
      <div class="fields">
        <label class="field full">${esc(t.project)}
          <span class="pick"><select data-new-project>${options}</select>
          ${projects ? "" : `<button data-projects title="${esc(t.loadProjects)}">${icon("folder")}${esc(t.more)}</button>`}</span>
        </label>
        <label class="field full">${esc(t.harness)}<select data-new-harness>${harnesses}</select></label>
      </div>
      ${this._composer("new", t.firstPrompt, t.start, !options)}
    </div>`
  }

  // Les noms d'entités répètent « Zyvro Studio <nom du Mac> » : on l'enlève,
  // la carte d'en-tête le dit déjà.
  _shortName(name, online) {
    let out = String(name).replace(/^Zyvro Studio\s+/i, "")
    for (const st of online) {
      const mac = String(st.name || "").replace(/^Zyvro Studio\s+/i, "")
      if (mac && out.toLowerCase().startsWith(mac.toLowerCase())) out = out.slice(mac.length).replace(/^[\s·:–-]+/, "")
    }
    return out || name
  }

  _entitiesCard(online) {
    const t = this.t
    const entities = this._zyvroEntities()
    this._entitySig = entities.map((e) => `${e.entity_id}=${e.state}`).join("|")
    const body = entities.length
      ? `<div class="list">${entities
          .map((e) => {
            const name = e.attributes.friendly_name || e.entity_id
            const value = this._hass.formatEntityState ? this._hass.formatEntityState(e) : e.state
            // Un éclair sur la valeur qui vient de changer : on voit ce qui bouge.
            const changed = this._entityValues.has(e.entity_id) && this._entityValues.get(e.entity_id) !== e.state
            this._entityValues.set(e.entity_id, e.state)
            const live = ["on", "working"].includes(e.state)
            return `<div class="item" title="${esc(e.entity_id)}"><span class="tiny${live ? " live" : ""}"></span><span class="grow">${esc(this._shortName(name, online))}</span><span class="val${changed ? " flash" : ""}">${esc(value)}</span></div>`
          })
          .join("")}</div>`
      : `<div class="empty">${esc(t.noEntities)}</div>`
    return `<div class="card">${this._head("zap", t.entities, `<span class="pill on" style="padding:2px 8px"><span class="d"></span>${esc(t.live)}</span>`)}${body}</div>`
  }

  _statusCard(studios, online) {
    const t = this.t
    const vision = `<span>${esc(t.vision)} : ${esc(this._state.vision_entity || t.visionAuto)}</span>`
    if (studios.length === 0) {
      return `<div class="card"><div class="mac"><span class="badge">${icon("laptop")}</span><div class="info">
        <div class="name">${esc(t.none)}</div><div class="muted" style="margin-top:4px">${esc(t.noneHelp)}</div>
        <div class="meta" style="margin-top:8px">${vision}</div></div></div></div>`
    }
    const rows = studios
      .map((st) => {
        const when = st.connected ? t.connectedAgo(this._ago(st.since)) : t.seenAgo(this._ago(st.since))
        const projects = (st.projects || []).map((p) => `<span class="chip">${icon("folder")}${esc(p)}</span>`).join("")
        const meta = [st.version && `Studio ${st.version}`, when, st.connected && t.count(st.sessions.length)].filter(Boolean)
        return `<div class="mac"><span class="badge${st.connected ? " on" : ""}">${icon("laptop")}</span><div class="info">
          <div class="name">${esc(st.name)}</div>
          <div class="meta">${meta.map((m) => `<span>${esc(m)}</span>`).join("")}${vision}</div>
          ${projects ? `<div class="chips">${projects}</div>` : ""}
        </div><span class="pill ${st.connected ? "on" : "off"}"><span class="d"></span>${esc(st.connected ? t.connected : t.disconnected)}</span></div>`
      })
      .join("")
    const help = online.length === 0 ? `<div class="muted" style="margin-top:12px">${esc(t.noneHelp)}</div>` : ""
    return `<div class="card">${rows}${help}</div>`
  }

  _sessionsCard(online) {
    const t = this.t
    const many = online.length > 1
    const sessions = online.flatMap((st) => st.sessions.map((se) => ({ ...se, studio: st.name })))
    const title = `<div class="section"><h2>${esc(t.sessions)}</h2><span class="count">${sessions.length || ""}</span></div>`
    if (!sessions.length) return `${title}<div class="empty">${icon("terminal")}<div style="margin-top:6px">${esc(t.noSessions)}</div></div>`
    return (
      title +
      sessions
        .map((se) => {
          const meta = [se.project, se.harness + (se.model ? ` · ${se.model}` : ""), se.background_tasks > 0 && t.background(se.background_tasks), many && se.studio, this._agoIso(se.updated_at)].filter(Boolean)
          return `<div class="card session ${esc(se.state)}">
          <div class="srow"><span class="avatar" style="${avatarStyle(se.harness)}">${esc((se.harness || "?").slice(0, 1))}</span>
            <div class="info"><div class="title">${esc(se.name)}</div><div class="meta">${meta.map((m) => `<span>${esc(m)}</span>`).join("")}</div></div>
            <span class="pill ${esc(se.state)}"><span class="d"></span>${esc(t.states[se.state] || se.state)}</span></div>
          ${se.last_agent_message ? `<div class="msg">${esc(se.last_agent_message)}</div>` : ""}
          ${se.state === "waiting" ? `<div class="wait">${icon("hand")}<span>${esc(t.waitingNoPrompt)}</span></div>` : this._composer(se.session_id, t.placeholder, t.send, false)}
        </div>`
        })
        .join("")
    )
  }

  _browserCard(online) {
    const t = this.t
    if (online.length === 0) return ""
    const buttons = online
      .map((st) => `<button data-views="${esc(st.id)}" class="${this._views ? "ghost" : "wide"}" title="${esc(this._views ? t.browserReload : t.browserLoad)}">${icon(this._views ? "refresh" : "eye")}${esc(this._views ? (online.length > 1 ? st.name : "") : t.browserLoad + (online.length > 1 ? ` · ${st.name}` : ""))}</button>`)
      .join("")
    let list = ""
    if (this._viewsError) list = `<div class="err">${esc(this._viewsError)}</div>`
    else if (this._views) {
      list = this._views.length
        ? `<div class="list">${this._views
            .map(
              (v) => `<div class="item"><span class="tiny${v.active ? " live" : ""}"></span><span class="grow">${esc(v.title || v.url || v.view)}<span class="sub">${esc(v.url)}${v.project ? ` · ${esc(v.project)}` : ""}</span></span>
              ${v.headless ? `<span class="chip">${esc(t.headless)}</span>` : ""}${v.active ? `<span class="chip">${esc(t.active)}</span>` : ""}</div>`
            )
            .join("")}</div>`
        : `<div class="empty">${esc(t.browserEmpty)}</div>`
    }
    return this._views || this._viewsError
      ? `<div class="card">${this._head("globe", t.browser, buttons)}${list}</div>`
      : `<div class="card">${this._head("globe", t.browser)}${buttons}</div>`
  }

  _imageCard(image) {
    const t = this.t
    if (!image) return `<div class="card">${this._head("eye", t.image)}<div class="empty">${esc(t.noImage)}</div></div>`
    const src = image.media_id ? this._images.get(image.media_id) : image.url
    const pic = src ? `<img class="shot" src="${esc(src)}" alt="">` : ""
    const qa = image.answer
      ? `<div class="qa"><div><b>${esc(t.question)}</b>${esc(image.question)}</div><div><b>${esc(t.answer)}</b>${esc(image.answer)}</div></div>`
      : ""
    const meta = [image.page, this._ago(image.at)].filter(Boolean)
    return `<div class="card">${this._head("eye", t.image)}${pic}<div class="meta" style="margin-bottom:10px">${meta.map((m) => `<span>${esc(m)}</span>`).join("")}</div>${qa}</div>`
  }

  _activityCard(activity) {
    const t = this.t
    const many = new Set(activity.map((a) => a.studio).filter(Boolean)).size > 1
    const body = activity.length
      ? `<div class="timeline">${activity
          .slice(0, 25)
          .map((a) => {
            const say = t.act[a.kind]
            const text = (many ? `${a.studio} · ` : "") + (say ? say(a) : a.kind)
            return `<div class="ev${a.ok ? "" : " bad"}"><span class="d"></span><span class="txt">${esc(text)}</span><span class="t">${esc(this._ago(a.at))}</span></div>`
          })
          .join("")}</div>`
      : `<div class="empty">${esc(t.noActivity)}</div>`
    return `<div class="card">${this._head("activity", t.activity)}${body}</div>`
  }
}

if (!customElements.get("zyvro-panel")) customElements.define("zyvro-panel", ZyvroPanel)
