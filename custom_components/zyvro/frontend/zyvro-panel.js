// Le panneau Zyvro de Home Assistant, disposé comme Studio : à gauche le Mac,
// ses projets ouverts et récents ; au centre le projet choisi, ses agents en
// onglets, la conversation et le champ de consigne ; à droite la maison
// (entités, activité, navigateur de Studio, dernière image regardée).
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
    busy: (n) => (n === 1 ? "1 agent travaille" : `${n} agents travaillent`),
    agents: (n) => (n === 0 ? "aucun agent" : n === 1 ? "1 agent" : `${n} agents`),
    noAgent: "aucun agent",
    recents: "Récents",
    newProject: "Nouveau projet",
    projectName: "Nom du projet",
    create: "Créer",
    creating: "Création…",
    createIn: (f) => `Créé dans ${f.replace(/^\/Users\/[^/]+/, "~")}, avec git.`,
    createNeedsFolder: "Studio crée les projets dans le dossier choisi dans Réglages › Home Assistant › New projects.",
    createdProject: (n) => `Projet « ${n} » créé et ouvert`,
    noOpenProject: "Aucun projet ouvert dans Studio.",
    notOpen: "récent, pas ouvert",
    newAgentIn: (n) => `Nouvel agent dans ${n}`,
    newAgentHelp: "Studio ouvre un terminal d'agent dans ce projet et lui envoie la consigne.",
    recentHelp: "Studio rouvre d'abord ce projet, puis y lance l'agent.",
    you: "Toi",
    noMessage: "Pas encore de message dans cette session.",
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
    projects: "Projets",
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
    busy: (n) => (n === 1 ? "1 agent working" : `${n} agents working`),
    agents: (n) => (n === 0 ? "no agent" : n === 1 ? "1 agent" : `${n} agents`),
    noAgent: "no agent",
    recents: "Recent",
    newProject: "New project",
    projectName: "Project name",
    create: "Create",
    creating: "Creating…",
    createIn: (f) => `Created in ${f.replace(/^\/Users\/[^/]+/, "~")}, with git.`,
    createNeedsFolder: "Studio creates projects in the folder chosen in Settings › Home Assistant › New projects.",
    createdProject: (n) => `Project '${n}' created and opened`,
    noOpenProject: "No project open in Studio.",
    notOpen: "recent, not open",
    newAgentIn: (n) => `New agent in ${n}`,
    newAgentHelp: "Studio opens an agent terminal in this project and sends it the instruction.",
    recentHelp: "Studio reopens this project first, then starts the agent there.",
    you: "You",
    noMessage: "No message in this session yet.",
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
    projects: "Projects",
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
  /* La disposition de Studio : projets | agents en onglets | la maison. */
  .wrap { max-width: 1600px; padding: 20px; }
  .layout { display: grid; gap: 18px; grid-template-columns: 270px minmax(0, 1fr) 330px; align-items: start; }
  .side, .extras { display: grid; gap: 18px; min-width: 0; position: sticky; top: 76px; }
  .extras { max-height: calc(100vh - 96px); overflow-y: auto; scrollbar-width: none; }
  .main { min-width: 0; }
  @media (max-width: 1280px) { .layout { grid-template-columns: 250px minmax(0, 1fr); } .extras { grid-column: 1 / -1; position: static; max-height: none; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); align-items: start; } }
  @media (max-width: 820px) { .layout { grid-template-columns: minmax(0, 1fr); } .side { position: static; } }

  .side-card { padding: 12px 8px; }
  .macrow { display: flex; align-items: center; gap: 10px; padding: 2px 6px 12px; min-width: 0; }
  .macrow .badge { width: 36px; height: 36px; border-radius: 10px; }
  .macrow .badge svg.i { width: 18px; height: 18px; }
  .macrow .info { min-width: 0; flex: 1; }
  .mname { font-weight: 600; font-size: 13.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .macrow .meta { font-size: 11.5px; }
  .help { padding: 0 6px 4px; }
  .shead { display: flex; align-items: center; gap: 6px; width: 100%; padding: 10px 8px 6px; border: 0; border-top: 1px solid hsl(var(--border)); border-radius: 0; background: none;
    font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; color: hsl(var(--muted)); }
  .shead .grow { flex: 1; }
  .shead.toggle { cursor: pointer; margin-top: 6px; }
  .shead.toggle:hover { color: hsl(var(--fg)); background: none; }
  .shead.toggle svg.i { width: 12px; height: 12px; }
  .shead .count { font-weight: 500; letter-spacing: 0; }
  .iconbtn { padding: 4px; border-radius: 6px; background: none; border: 0; color: hsl(var(--muted)); }
  .iconbtn:hover { background: rgba(255,255,255,.08); color: hsl(var(--fg)); }
  .iconbtn svg.i { width: 14px; height: 14px; }
  .plist { display: grid; gap: 1px; }
  .prow { position: relative; display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; padding: 7px 8px; border: 0; border-radius: 8px; background: none; color: hsl(var(--muted)); font-weight: 400; }
  .prow:hover { background: rgba(255,255,255,.05); color: hsl(var(--fg)); border: 0; }
  .prow.active { background: rgba(255,255,255,.09); color: hsl(var(--fg)); }
  .prow.active::before { content: ""; position: absolute; left: -2px; top: 8px; bottom: 8px; width: 3px; border-radius: 3px; background: hsl(var(--primary)); }
  .prow.recent .picon { opacity: .75; }
  .ptext { min-width: 0; flex: 1; display: grid; }
  .pname { font-size: 13.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: inherit; }
  .prow.active .pname { font-weight: 600; }
  .psub { font-size: 11.5px; color: hsl(var(--muted) / .85); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pcount { font-size: 11px; color: hsl(243 90% 76%); }
  .picon { display: inline-grid; place-items: center; flex: none; border-radius: 8px; color: #fff; font-weight: 700; letter-spacing: -.02em; }
  .sdot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: hsl(var(--muted) / .5); }
  .sdot.working { background: hsl(var(--primary)); animation: pulse 1.4s ease-in-out infinite; }
  .sdot.waiting { background: hsl(var(--warn)); box-shadow: 0 0 0 3px hsl(var(--warn) / .2); }
  .create { display: flex; gap: 6px; padding: 2px 6px 4px; }
  .create input { flex: 1; min-width: 0; font: inherit; font-size: 13px; color: hsl(var(--fg)); background: hsl(var(--bg) / .6); border: 1px solid hsl(var(--input)); border-radius: 8px; padding: 6px 9px; outline: 0; }
  .create input:focus { border-color: hsl(var(--primary) / .7); box-shadow: 0 0 0 3px hsl(var(--primary) / .18); }
  .create button { padding: 6px 10px; }
  .tiny-note { font-size: 11.5px; padding: 2px 8px 8px; }

  .work { padding: 0; overflow: hidden; }
  .phead { display: flex; align-items: center; gap: 14px; padding: 18px 20px 14px; min-width: 0; }
  .phead .info { min-width: 0; }
  h1 { margin: 0; font-size: 19px; font-weight: 600; letter-spacing: -.01em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tabs { display: flex; gap: 2px; padding: 0 12px; border-bottom: 1px solid hsl(var(--border)); overflow-x: auto; scrollbar-width: none; }
  .tabs::-webkit-scrollbar { display: none; }
  .tab { position: relative; flex: none; display: inline-flex; align-items: center; gap: 8px; max-width: 230px; padding: 9px 12px 11px; border: 0; border-radius: 8px 8px 0 0; background: none; color: hsl(var(--muted)); font-weight: 500; }
  .tab:hover { background: rgba(255,255,255,.04); color: hsl(var(--fg)); border: 0; }
  .tab.active { color: hsl(var(--fg)); background: rgba(255,255,255,.05); }
  .tab.active::after { content: ""; position: absolute; left: 10px; right: 10px; bottom: -1px; height: 2px; border-radius: 2px; background: hsl(var(--primary)); }
  .tab .tname { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tab .tname:empty { display: none; }
  .tab.add { color: hsl(var(--muted)); }
  .mini { width: 18px; height: 18px; border-radius: 5px; flex: none; display: inline-grid; place-items: center; font-size: 10.5px; font-weight: 700; color: #fff; text-transform: uppercase; }
  .pane { padding: 18px 20px 20px; }
  .ahead { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .ahead .info { min-width: 0; flex: 1; }
  .aname { font-weight: 600; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .convo { display: grid; gap: 12px; margin-top: 16px; max-height: min(62vh, 720px); overflow-y: auto; padding-right: 4px; align-content: start; }
  .convo::-webkit-scrollbar { width: 8px; } .convo::-webkit-scrollbar-thumb { background: hsl(var(--border)); border-radius: 6px; }
  .tools { justify-self: start; display: inline-flex; align-items: center; gap: 8px; max-width: 88%; font-size: 12px; color: hsl(var(--muted)); padding: 3px 10px; border-radius: 8px; background: rgba(255,255,255,.025); border: 1px dashed hsl(var(--border)); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .tools span:first-of-type { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tools svg.i { width: 12px; height: 12px; }
  .tools .more { flex: none; color: hsl(var(--muted) / .8); }
  .bubble pre { margin: 8px 0; padding: 10px 12px; border-radius: 8px; background: hsl(var(--bg)); border: 1px solid hsl(var(--border)); overflow-x: auto; white-space: pre; }
  .bubble pre code { background: none; padding: 0; font-size: 12px; }
  .bubble .h { display: inline-block; margin-top: 4px; }
  .bubble { max-width: 88%; padding: 10px 14px; border-radius: 14px; font-size: 13.5px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; }
  .bubble .who { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; color: hsl(var(--muted)); margin-bottom: 4px; text-transform: uppercase; letter-spacing: .06em; white-space: normal; }
  .bubble.me { justify-self: end; background: hsl(var(--primary) / .16); border: 1px solid hsl(var(--primary) / .3); border-bottom-right-radius: 4px; }
  .bubble.agent { justify-self: start; background: rgba(255,255,255,.03); border: 1px solid hsl(var(--border)); border-bottom-left-radius: 4px; color: hsl(0 0% 88%); }
  .bubble code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; background: rgba(255,255,255,.07); border-radius: 5px; padding: 1px 5px; }
  .typing { display: flex; align-items: center; gap: 4px; font-size: 12px; color: hsl(var(--muted)); padding-left: 4px; }
  .typing span { width: 5px; height: 5px; border-radius: 50%; background: hsl(var(--primary)); animation: blink 1.2s infinite; }
  .typing span:nth-child(2) { animation-delay: .2s; } .typing span:nth-child(3) { animation-delay: .4s; margin-right: 6px; }
  @keyframes blink { 0%, 80%, 100% { opacity: .25; } 40% { opacity: 1; } }
  .newagent { display: grid; gap: 14px; }
  .newagent .compose { margin-top: 0; }
  .nhead { display: flex; gap: 12px; align-items: flex-start; }
  .nhead > svg.i { width: 20px; height: 20px; margin-top: 2px; color: hsl(243 90% 76%); }
  .hero { text-align: center; padding: 56px 24px; display: grid; justify-items: center; gap: 10px; }
  .hero p { max-width: 460px; margin: 0; }
  .badge.big { width: 56px; height: 56px; border-radius: 16px; }
  .pill.slim { padding: 2px 8px; }
  .summary { min-width: 0; display: flex; }
  .summary .pill { overflow: hidden; text-overflow: ellipsis; max-width: 100%; }

  /* Téléphone : les projets deviennent une rangée qui défile, comme des
     onglets, pour que l'agent choisi soit visible sans faire défiler la page. */
  @media (max-width: 820px) {
    .top { padding-right: 12px; }
    .top .sub { display: none; }
    .wrap { padding: 12px; }
    .layout { gap: 12px; }
    .side-card { padding: 10px 6px 8px; }
    .macrow { padding-bottom: 8px; }
    .plist { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding: 2px 4px 4px; }
    .plist::-webkit-scrollbar { display: none; }
    .prow { width: auto; flex: none; max-width: 200px; padding: 6px 10px 6px 6px; border: 1px solid hsl(var(--border)); }
    .prow.active { border-color: hsl(var(--primary) / .6); }
    .prow.active::before { display: none; }
    .prow .psub { display: none; }
    .prow .picon { width: 22px !important; height: 22px !important; font-size: 9px !important; border-radius: 6px; }
    .shead { padding-top: 8px; }
    .phead { padding: 14px 14px 10px; }
    .pane { padding: 14px; }
    .tabs { padding: 0 6px; }
    .bubble { max-width: 100%; }
  }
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
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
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

// L'icône générée d'un projet, la même que dans Studio (shared/projectIcon.ts) :
// deux lettres sur une couleur tirée du chemin. Ici on n'a souvent que le nom
// (l'état de Studio donne les noms des projets ouverts) : la couleur vient du
// chemin quand on le connaît, sinon du nom.
function fnv(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}
function projectLetters(name) {
  const parts = String(name).replace(/([a-z0-9])([A-Z])/g, "$1 $2").split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) {
    const [a, b] = [...parts[0]]
    return (a + (b ?? "")).toUpperCase()
  }
  return ([...parts[0]][0] + [...parts[1]][0]).toUpperCase()
}
function projectIcon(name, path, size = 30) {
  const h = fnv(path || name)
  const bg = `hsl(${h % 360} ${55 + ((h >>> 9) % 15)}% ${38 + ((h >>> 17) % 8)}%)`
  return `<span class="picon" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.4)}px;background:${bg}">${esc(projectLetters(name))}</span>`
}
// Le dossier qui contient le projet, en deux segments (comme ProjectsPanel).
const parentHint = (dir) => {
  const parts = String(dir || "").replace(/[\\/]+$/, "").split(/[\\/]/).filter(Boolean)
  parts.pop()
  return parts.slice(-2).join("/")
}
// « Zyvro Studio (MacBook-Pro-de-Jeremy-3) » → « MacBook-Pro-de-Jeremy-3 ».
const macName = (name) => String(name || "").replace(/^Zyvro Studio\s*\((.*)\)$/i, "$1").replace(/^Zyvro Studio\s+/i, "") || name
// Le texte d'un agent arrive en Markdown : on rend les blocs de code, le code
// en ligne, le gras et les titres ; le reste reste du texte. Tout est échappé
// d'abord, donc aucune balise venue du message ne passe.
const inline = (text) =>
  esc(text)
    .replace(/`([^`\n]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>")
    .replace(/^#{1,6}\s+(.+)$/gm, "<b class=\"h\">$1</b>")
const md = (text) =>
  String(text ?? "")
    .split(/```[\w-]*\n?/)
    .map((part, i) => (i % 2 ? `<pre><code>${esc(part.replace(/\n$/, ""))}</code></pre>` : inline(part)))
    .join("")
// Une notification de tâche de fond n'est pas une consigne de quelqu'un.
const isPrompt = (text) => !!text && !/^\s*<task-notification>/.test(text)

const STATE_RANK = { waiting: 0, working: 1, idle: 2, unknown: 3 }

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
    // le DOM. Clé : l'id de la session, ou "new:<projet>" pour un nouvel agent.
    this._drafts = new Map()
    this._files = new Map()
    this._sending = new Set()
    this._notes = new Map() // clé -> { ok, text }
    // Ce qui est choisi, comme dans Studio : un projet à gauche, un onglet
    // d'agent en haut. Clé de projet : "<id du Mac>::<nom>".
    this._project = null
    this._tab = new Map() // clé de projet -> id de session ou "new"
    this._known = null // réponse de zyvro/panel/projects (chemins, récents)
    this._knownSig = ""
    this._showRecent = true
    this._creating = false
    this._newHarness = ""
    this._entitySig = ""
    this._entityValues = new Map()
    // La conversation de l'onglet ouvert, lue à part (messages entiers) :
    // id de session -> { sig, turns, loading }.
    this._convo = new Map()
  }

  set hass(hass) {
    const first = !this._hass
    this._hass = hass
    if (this._menu) this._menu.hass = hass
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

  _zyvroEntities() {
    const hass = this._hass
    if (!hass) return []
    const reg = hass.entities || {}
    return Object.values(hass.states)
      .filter((st) => reg[st.entity_id]?.platform === "zyvro")
      .sort((a, b) => a.entity_id.localeCompare(b.entity_id))
  }

  _subscribe() {
    if (this._unsub || !this._hass) return
    this._unsub = this._hass.connection.subscribeMessage(
      (state) => {
        this._state = state
        this._resolveImage()
        this._maybeLoadProjects()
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

  // Les chemins et les projets récents ne sont pas dans l'état poussé : on les
  // demande à Studio à l'ouverture, puis chaque fois que la liste des projets
  // ouverts change (un projet ouvert ou fermé sur le Mac).
  _maybeLoadProjects() {
    const online = (this._state?.studios || []).filter((st) => st.connected)
    const sig = online.map((st) => `${st.id}:${(st.projects || []).join(",")}`).join("|")
    if (sig === this._knownSig) return
    this._knownSig = sig
    if (online.length) this._loadProjects(online)
  }

  async _loadProjects(online) {
    const known = {}
    for (const st of online) {
      try {
        known[st.id] = await this._hass.callWS({ type: "zyvro/panel/projects", studio_id: st.id })
      } catch (err) {
        known[st.id] = { error: err?.message || String(err) }
      }
    }
    this._known = known
    this._render()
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

  // L'état poussé coupe les messages ; l'onglet ouvert lit sa conversation
  // entière, et la relit quand la session bouge (nouveau message, autre état).
  _ensureConvo(se, studio) {
    const sig = `${se.updated_at}|${se.state}|${(se.last_agent_message || "").length}|${(se.last_user_message || "").length}`
    const have = this._convo.get(se.session_id)
    if (have && (have.sig === sig || have.loading === sig)) return
    this._convo.set(se.session_id, { ...(have || {}), loading: sig })
    this._hass
      .callWS({ type: "zyvro/panel/read", session_id: se.session_id, studio_id: studio.id, turns: 4 })
      .then((res) => this._convo.set(se.session_id, { sig, turns: res?.turns || [] }))
      .catch(() => this._convo.set(se.session_id, { ...(this._convo.get(se.session_id) || {}), sig, loading: null }))
      .finally(() => this._render())
  }

  _ago(seconds) {
    if (!seconds) return ""
    return this.t.ago(Math.max(0, Math.round(Date.now() / 1000 - seconds)))
  }

  _agoIso(iso) {
    const ms = iso ? Date.parse(iso) : NaN
    return Number.isNaN(ms) ? "" : this._ago(ms / 1000)
  }

  // Les projets, Mac par Mac : les ouverts (avec leurs agents), puis les
  // récents qui ne sont pas ouverts.
  _projects(online) {
    const out = []
    for (const st of online) {
      const known = this._known?.[st.id] || {}
      const paths = new Map((known.open || []).map((p) => [p.name, p.path]))
      const names = [...(st.projects || [])]
      // Une session dans un projet que la liste n'a pas (fenêtre en cours
      // d'ouverture) : on le montre quand même.
      for (const se of st.sessions) if (se.project && !names.includes(se.project)) names.push(se.project)
      for (const name of names) {
        const sessions = st.sessions
          .filter((se) => se.project === name)
          .sort((a, b) => (STATE_RANK[a.state] ?? 9) - (STATE_RANK[b.state] ?? 9) || String(b.updated_at || "").localeCompare(String(a.updated_at || "")))
        out.push({ key: `${st.id}::${name}`, studio: st, name, path: paths.get(name) || "", open: true, sessions })
      }
      for (const p of known.recent || []) {
        if (names.includes(p.name) && paths.get(p.name) === p.path) continue
        if (names.includes(p.name) && !paths.size) continue
        out.push({ key: `${st.id}::recent::${p.path}`, studio: st, name: p.name, path: p.path, open: false, sessions: [], openedAt: p.opened_at })
      }
    }
    return out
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
    const busy = online.flatMap((st) => st.sessions).filter((se) => se.state === "working").length
    summary.innerHTML = online.length
      ? `<span class="pill on"><span class="d"></span>${esc(online.length === 1 ? macName(online[0].name) : t.macs(online.length))}${busy ? ` · ${esc(t.busy(busy))}` : ""}</span>`
      : `<span class="pill off"><span class="d"></span>${esc(t.none)}</span>`

    const projects = this._projects(online)
    // Le projet choisi : celui d'avant s'il existe encore, sinon le premier qui
    // a un agent qui attend ou travaille, sinon le premier ouvert.
    if (!projects.some((p) => p.key === this._project)) {
      const pick = projects.find((p) => p.sessions.some((se) => se.state === "waiting")) || projects.find((p) => p.sessions.some((se) => se.state === "working")) || projects.find((p) => p.open) || projects[0]
      this._project = pick?.key ?? null
    }
    const current = projects.find((p) => p.key === this._project) || null

    // La conversation garde sa position : en bas si on y était (on suit les
    // nouveaux messages), sinon là où on lisait.
    const convoEl = root.querySelector(".convo")
    const convoKey = convoEl?.dataset.session
    const convoPos = convoEl ? { top: convoEl.scrollTop, bottom: convoEl.scrollHeight - convoEl.scrollTop - convoEl.clientHeight < 40 } : null
    // Le champ où l'on écrit garde le curseur à travers le redessin.
    const active = root.activeElement
    const focusKey = active?.dataset?.draft ?? null
    const selection = focusKey !== null ? [active.selectionStart, active.selectionEnd] : null
    wrap.innerHTML = `<div class="layout">
        <aside class="side">${this._sidebar(studios, online, projects)}</aside>
        <main class="main">${this._workspace(online, current)}</main>
        <aside class="extras">${this._entitiesCard()}${this._activityCard(s.activity || [])}${this._browserCard(online)}${this._imageCard(s.last_image)}</aside>
      </div>`
    this._wire(wrap, online, projects)
    const convo = wrap.querySelector(".convo")
    if (convo) {
      if (convoPos && convo.dataset.session === convoKey && !convoPos.bottom) convo.scrollTop = convoPos.top
      else convo.scrollTop = convo.scrollHeight
    }
    if (focusKey !== null) {
      const el = wrap.querySelector(`[data-draft="${CSS.escape(focusKey)}"]`)
      if (el) {
        el.focus()
        if (selection && el.setSelectionRange) el.setSelectionRange(selection[0], selection[1])
      }
    }
  }

  _wire(wrap, online, projects) {
    for (const btn of wrap.querySelectorAll("button[data-views]")) {
      btn.addEventListener("click", () => this._loadViews(btn.dataset.views))
    }
    for (const row of wrap.querySelectorAll("[data-project]")) {
      row.addEventListener("click", () => {
        this._project = row.dataset.project
        this._render()
      })
    }
    for (const tab of wrap.querySelectorAll("[data-tab]")) {
      tab.addEventListener("click", () => {
        this._tab.set(this._project, tab.dataset.tab)
        this._render()
      })
    }
    wrap.querySelector("[data-toggle-recent]")?.addEventListener("click", () => {
      this._showRecent = !this._showRecent
      this._render()
    })
    wrap.querySelector("[data-new-project-toggle]")?.addEventListener("click", () => {
      this._creating = !this._creating
      this._notes.delete("create")
      this._render()
      if (this._creating) this.shadowRoot.querySelector('[data-draft="create"]')?.focus()
    })
    const createInput = wrap.querySelector('input[data-draft="create"]')
    if (createInput) {
      createInput.addEventListener("input", () => this._drafts.set("create", createInput.value))
      createInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault()
          this._create(online)
        } else if (ev.key === "Escape") {
          this._creating = false
          this._render()
        }
      })
    }
    wrap.querySelector("button[data-create]")?.addEventListener("click", () => this._create(online))
    for (const area of wrap.querySelectorAll("textarea[data-draft]")) {
      area.addEventListener("input", () => this._drafts.set(area.dataset.draft, area.value))
      area.addEventListener("keydown", (ev) => {
        // ⌘/Ctrl + Entrée envoie ; Entrée seule fait un saut de ligne.
        if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) {
          ev.preventDefault()
          this._send(area.dataset.draft, online, projects)
        }
      })
    }
    for (const input of wrap.querySelectorAll("input[type=file][data-files]")) {
      input.addEventListener("change", () => {
        const key = input.dataset.files
        this._files.set(key, [...(this._files.get(key) || []), ...input.files])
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
      btn.addEventListener("click", () => this._send(btn.dataset.send, online, projects))
    }
    const harness = wrap.querySelector("select[data-new-harness]")
    harness?.addEventListener("change", () => (this._newHarness = harness.value))
  }

  async _post(form) {
    const res = await this._hass.fetchWithAuth("/api/zyvro/panel/send", { method: "POST", body: form })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`)
    return body.result || {}
  }

  // Envoyer : une consigne à une session (clé = son id) ou un nouvel agent
  // (clé "new:<projet>"). En multipart vers la route HTTP de l'intégration —
  // le websocket de Home Assistant refuse les messages de plus de 4 Mo.
  async _send(key, online, projects) {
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
    const fresh = key.startsWith("new:")
    if (fresh) {
      const project = projects.find((p) => p.key === key.slice(4))
      if (!project) return
      form.append("action", "start")
      // Le chemin quand on le connaît (un récent n'a que lui), sinon le nom
      // d'un projet ouvert, que Studio reconnaît aussi.
      form.append("project", project.path || project.name)
      form.append("studio_id", project.studio.id)
      if (this._newHarness) form.append("harness", this._newHarness)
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
      const result = await this._post(form)
      this._drafts.delete(key)
      this._files.delete(key)
      this._notes.set(key, { ok: true, text: fresh ? t.started(result.name) : t.sent })
      // Le nouvel agent arrive par l'état poussé : on ouvrira son onglet.
      if (fresh && result.session_id) this._tab.set(key.slice(4), result.session_id)
    } catch (err) {
      this._notes.set(key, { ok: false, text: err?.message || String(err) })
    } finally {
      this._sending.delete(key)
      this._render()
    }
  }

  async _create(online) {
    const t = this.t
    const name = (this._drafts.get("create") || "").trim()
    if (!name || this._sending.has("create")) return
    const form = new FormData()
    form.append("action", "create")
    form.append("name", name)
    if (online[0]) form.append("studio_id", online[0].id)
    this._sending.add("create")
    this._render()
    try {
      const result = await this._post(form)
      this._drafts.delete("create")
      this._creating = false
      this._notes.set("create", { ok: true, text: t.createdProject(result.name || name) })
      // Studio l'ouvre : il arrive dans la liste au prochain état, on le choisit.
      if (online[0]) {
        const key = `${online[0].id}::${result.name || name}`
        this._project = key
        this._tab.set(key, "new")
      }
    } catch (err) {
      this._notes.set("create", { ok: false, text: err?.message || String(err) })
    } finally {
      this._sending.delete("create")
      this._render()
    }
  }

  // ——— Colonne de gauche : le Mac, les projets ouverts, les récents ———

  _sidebar(studios, online, projects) {
    const t = this.t
    const macs = studios.length
      ? studios
          .map(
            (st) => `<div class="macrow"><span class="badge${st.connected ? " on" : ""}">${icon("laptop")}</span><div class="info">
            <div class="mname" title="${esc(st.name)}">${esc(macName(st.name))}</div>
            <div class="meta"><span>${esc(st.connected ? t.connectedAgo(this._ago(st.since)) : t.seenAgo(this._ago(st.since)))}</span>${st.version ? `<span>${esc(st.version.replace(/^0\.1\.0-/, ""))}</span>` : ""}</div></div></div>`
          )
          .join("")
      : `<div class="macrow"><span class="badge">${icon("laptop")}</span><div class="info"><div class="mname">${esc(t.none)}</div></div></div>`
    const help = online.length === 0 ? `<div class="muted help">${esc(t.noneHelp)}</div>` : ""
    if (online.length === 0) return `<div class="card side-card">${macs}${help}</div>`

    const many = online.length > 1
    const open = projects.filter((p) => p.open)
    const recent = projects.filter((p) => !p.open)
    const row = (p) => {
      const working = p.sessions.filter((se) => se.state === "working").length
      const waiting = p.sessions.filter((se) => se.state === "waiting").length
      const sub = p.open
        ? [p.sessions.length ? t.agents(p.sessions.length) : t.noAgent, many && macName(p.studio.name)].filter(Boolean).join(" · ")
        : [parentHint(p.path), this._agoIso(p.openedAt)].filter(Boolean).join(" · ")
      const dot = waiting ? `<span class="sdot waiting" title="${esc(t.states.waiting)}"></span>` : working ? `<span class="sdot working" title="${esc(t.states.working)}"></span>` : ""
      return `<button class="prow${p.key === this._project ? " active" : ""}${p.open ? "" : " recent"}" data-project="${esc(p.key)}" title="${esc(p.path || p.name)}">
        ${projectIcon(p.name, p.path, 28)}
        <span class="ptext"><span class="pname">${esc(p.name)}</span><span class="psub">${esc(sub)}</span></span>
        ${dot}${working > 1 ? `<span class="pcount">${working}</span>` : ""}
      </button>`
    }
    const createNote = this._notes.get("create")
    const folder = Object.values(this._known || {}).find((k) => k?.new_projects_folder)?.new_projects_folder
    const create = this._creating
      ? `<div class="create"><input data-draft="create" placeholder="${esc(t.projectName)}" value="${esc(this._drafts.get("create") || "")}" maxlength="60" spellcheck="false">
          <button class="primary" data-create ${this._sending.has("create") ? "disabled" : ""}>${esc(this._sending.has("create") ? t.creating : t.create)}</button></div>
          <div class="muted tiny-note">${esc(folder ? t.createIn(folder) : t.createNeedsFolder)}</div>`
      : ""
    return `<div class="card side-card">
      ${macs}
      <div class="shead"><span>${esc(t.projects)}</span><span class="grow"></span>
        <button class="iconbtn" data-new-project-toggle title="${esc(t.newProject)}">${icon(this._creating ? "x" : "plus")}</button></div>
      ${create}${createNote ? `<div class="${createNote.ok ? "ok" : "err"} tiny-note">${esc(createNote.text)}</div>` : ""}
      <div class="plist">${open.length ? open.map(row).join("") : `<div class="muted tiny-note">${esc(t.noOpenProject)}</div>`}</div>
      ${
        recent.length
          ? `<button class="shead toggle" data-toggle-recent>${icon(this._showRecent ? "down" : "right")}<span>${esc(t.recents)}</span><span class="count">${recent.length}</span></button>
             ${this._showRecent ? `<div class="plist">${recent.map(row).join("")}</div>` : ""}`
          : ""
      }
    </div>`
  }

  // ——— Au centre : le projet choisi, ses agents en onglets ———

  _workspace(online, project) {
    const t = this.t
    if (online.length === 0) {
      return `<div class="card hero"><span class="badge big">${icon("laptop")}</span><h1>${esc(t.none)}</h1><p class="muted">${esc(t.noneHelp)}</p></div>`
    }
    if (!project) return `<div class="card hero"><span class="badge big">${icon("folder")}</span><h1>${esc(t.noOpenProject)}</h1></div>`
    const sessions = project.sessions
    let tab = this._tab.get(project.key)
    if (tab !== "new" && !sessions.some((se) => se.session_id === tab)) tab = sessions[0]?.session_id || "new"
    const tabs = sessions
      .map(
        (se) => `<button class="tab${se.session_id === tab ? " active" : ""}" data-tab="${esc(se.session_id)}" title="${esc(se.name)}">
          <span class="sdot ${esc(se.state)}"></span><span class="mini" style="${avatarStyle(se.harness)}">${esc((se.harness || "?").slice(0, 1))}</span><span class="tname">${esc(se.name)}</span></button>`
      )
      .join("")
    const head = `<div class="phead">${projectIcon(project.name, project.path, 40)}<div class="info">
        <h1>${esc(project.name)}</h1>
        <div class="meta">${project.path ? `<span title="${esc(project.path)}">${esc(project.path.replace(/^\/Users\/[^/]+/, "~"))}</span>` : ""}${project.open ? `<span>${esc(t.agents(sessions.length))}</span>` : `<span>${esc(t.notOpen)}</span>`}${online.length > 1 ? `<span>${esc(macName(project.studio.name))}</span>` : ""}</div>
      </div></div>`
    const open = sessions.find((se) => se.session_id === tab)
    if (open) this._ensureConvo(open, project.studio)
    const body = tab === "new" ? this._newAgent(project) : this._agent(open)
    return `<div class="card work">${head}
      <div class="tabs" role="tablist">${tabs}<button class="tab add${tab === "new" ? " active" : ""}" data-tab="new" title="${esc(t.newAgent)}">${icon("plus")}<span class="tname">${esc(sessions.length ? "" : t.newAgent)}</span></button></div>
      <div class="pane">${body}</div>
    </div>`
  }

  _agent(se) {
    const t = this.t
    const meta = [se.harness + (se.model ? ` · ${se.model}` : ""), se.background_tasks > 0 && t.background(se.background_tasks), this._agoIso(se.updated_at)].filter(Boolean)
    const who = (role) =>
      role === "user"
        ? `<div class="who">${esc(t.you)}</div>`
        : `<div class="who"><span class="mini" style="${avatarStyle(se.harness)}">${esc((se.harness || "?").slice(0, 1))}</span>${esc(se.harness)}</div>`
    const loaded = this._convo.get(se.session_id)?.turns
    let items
    if (loaded?.length) {
      // Les outils à la suite se regroupent en une ligne discrète, comme les
      // appels repliés de Studio : on suit le fil sans les lire un par un.
      items = []
      for (const turn of loaded) {
        if (turn.role === "tool") {
          const last = items[items.length - 1]
          if (last?.tools) last.tools.push(turn.text)
          else items.push({ tools: [turn.text] })
        } else if (turn.role === "assistant" || isPrompt(turn.text)) items.push(turn)
      }
    } else {
      // Pas encore lue : ce que l'état poussé en sait (coupé à 600 caractères).
      items = [isPrompt(se.last_user_message) && { role: "user", text: se.last_user_message }, se.last_agent_message && { role: "assistant", text: se.last_agent_message }].filter(Boolean)
    }
    const html = items
      .map((it) =>
        it.tools
          ? `<div class="tools" title="${esc(it.tools.join("\n"))}">${icon("terminal")}<span>${esc(it.tools[it.tools.length - 1])}</span>${it.tools.length > 1 ? `<span class="more">+${it.tools.length - 1}</span>` : ""}</div>`
          : `<div class="bubble ${it.role === "user" ? "me" : "agent"}">${who(it.role)}<div class="text">${md(it.text)}</div></div>`
      )
      .join("")
    const working = se.state === "working" ? `<div class="typing"><span></span><span></span><span></span>${esc(t.states.working)}…</div>` : ""
    return `<div class="ahead"><div class="info"><div class="aname">${esc(se.name)}</div><div class="meta">${meta.map((m) => `<span>${esc(m)}</span>`).join("")}</div></div>
        <span class="pill ${esc(se.state)}"><span class="d"></span>${esc(t.states[se.state] || se.state)}</span></div>
      <div class="convo" data-session="${esc(se.session_id)}">${html}${working}${html || working ? "" : `<div class="empty">${esc(t.noMessage)}</div>`}</div>
      ${se.state === "waiting" ? `<div class="wait">${icon("hand")}<span>${esc(t.waitingNoPrompt)}</span></div>` : this._composer(se.session_id, t.placeholder, t.send, false)}`
  }

  _newAgent(project) {
    const t = this.t
    const key = `new:${project.key}`
    const harnesses = [`<option value="">${esc(t.harnessDefault)}</option>`, ...HARNESSES.map((h) => `<option value="${h}" ${h === this._newHarness ? "selected" : ""}>${h}</option>`)].join("")
    return `<div class="newagent">
        <div class="nhead">${icon("sparkles")}<div><div class="aname">${esc(t.newAgentIn(project.name))}</div>
          <div class="muted">${esc(project.open ? t.newAgentHelp : t.recentHelp)}</div></div></div>
        <label class="field">${esc(t.harness)}<select data-new-harness>${harnesses}</select></label>
        ${this._composer(key, t.firstPrompt, t.start, false)}
      </div>`
  }

  _composer(key, placeholder, sendLabel, disabled) {
    const t = this.t
    const files = this._files.get(key) || []
    const sending = this._sending.has(key)
    const note = this._notes.get(key)
    const chips = files.map((f, i) => `<span class="chip file" data-key="${esc(key)}" data-index="${i}" title="${esc(t.remove)}">${icon("clip")}${esc(f.name)}${icon("x")}</span>`).join("")
    const status = note ? `<span class="note ${note.ok ? "ok" : "err"}">${esc(note.text)}</span>` : `<span class="kbd">${esc(t.shortcut)}</span>`
    return `<div class="compose">
      <textarea rows="3" data-draft="${esc(key)}" placeholder="${esc(placeholder)}" ${disabled ? "disabled" : ""}>${esc(this._drafts.get(key) || "")}</textarea>
      ${chips ? `<div class="chips">${chips}</div>` : ""}
      <div class="bar">
        <input type="file" multiple data-files="${esc(key)}">
        <button class="ghost" data-pick="${esc(key)}" title="${esc(t.attach)}" ${disabled || sending ? "disabled" : ""}>${icon("clip")}${esc(t.attach)}</button>
        <span class="grow">${status}</span>
        <button class="primary" data-send="${esc(key)}" ${disabled || sending ? "disabled" : ""}>${esc(sending ? t.sending : sendLabel)}${sending ? "" : icon("send")}</button>
      </div>
    </div>`
  }

  // ——— À droite : la maison ———

  _head(iconName, title, extra = "") {
    return `<div class="head"><span class="ico">${icon(iconName)}</span><h2>${esc(title)}</h2><span class="grow"></span>${extra}</div>`
  }

  // Les noms d'entités commencent tous par « Zyvro Studio <nom du Mac> » : on
  // retire les mots qu'ils ont tous en commun.
  _entityNames(entities) {
    const names = entities.map((e) => String(e.attributes.friendly_name || e.entity_id))
    if (names.length < 2) return names.map((n) => n.replace(/^Zyvro Studio\s+/i, "") || n)
    const words = names.map((n) => n.split(/\s+/))
    let common = 0
    while (words.every((w) => w.length > common + 1 && w[common].toLowerCase() === words[0][common].toLowerCase())) common++
    return words.map((w, i) => w.slice(common).join(" ") || names[i])
  }

  _entitiesCard() {
    const t = this.t
    const entities = this._zyvroEntities()
    this._entitySig = entities.map((e) => `${e.entity_id}=${e.state}`).join("|")
    const names = this._entityNames(entities)
    const body = entities.length
      ? `<div class="list">${entities
          .map((e, i) => {
            const value = this._hass.formatEntityState ? this._hass.formatEntityState(e) : e.state
            // Un éclair sur la valeur qui vient de changer : on voit ce qui bouge.
            const changed = this._entityValues.has(e.entity_id) && this._entityValues.get(e.entity_id) !== e.state
            this._entityValues.set(e.entity_id, e.state)
            const live = ["on", "working"].includes(e.state)
            return `<div class="item" title="${esc(e.entity_id)}"><span class="tiny${live ? " live" : ""}"></span><span class="grow">${esc(names[i])}</span><span class="val${changed ? " flash" : ""}">${esc(value)}</span></div>`
          })
          .join("")}</div>`
      : `<div class="empty">${esc(t.noEntities)}</div>`
    return `<div class="card">${this._head("zap", t.entities, `<span class="pill on slim"><span class="d"></span>${esc(t.live)}</span>`)}${body}</div>`
  }

  _browserCard(online) {
    const t = this.t
    if (online.length === 0) return ""
    const buttons = online
      .map((st) => `<button data-views="${esc(st.id)}" class="${this._views ? "ghost" : "wide"}" title="${esc(this._views ? t.browserReload : t.browserLoad)}">${icon(this._views ? "refresh" : "eye")}${esc(this._views ? (online.length > 1 ? macName(st.name) : "") : t.browserLoad + (online.length > 1 ? ` · ${macName(st.name)}` : ""))}</button>`)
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
    const qa = image.answer ? `<div class="qa"><div><b>${esc(t.question)}</b>${esc(image.question)}</div><div><b>${esc(t.answer)}</b>${esc(image.answer)}</div></div>` : ""
    const meta = [image.page, this._ago(image.at)].filter(Boolean)
    return `<div class="card">${this._head("eye", t.image)}${pic}<div class="meta" style="margin-bottom:10px">${meta.map((m) => `<span>${esc(m)}</span>`).join("")}</div>${qa}</div>`
  }

  _activityCard(activity) {
    const t = this.t
    const many = new Set(activity.map((a) => a.studio).filter(Boolean)).size > 1
    const body = activity.length
      ? `<div class="timeline">${activity
          .slice(0, 12)
          .map((a) => {
            const say = t.act[a.kind]
            const text = (many ? `${macName(a.studio)} · ` : "") + (say ? say(a) : a.kind)
            return `<div class="ev${a.ok ? "" : " bad"}"><span class="d"></span><span class="txt">${esc(text)}</span><span class="t">${esc(this._ago(a.at))}</span></div>`
          })
          .join("")}</div>`
      : `<div class="empty">${esc(t.noActivity)}</div>`
    return `<div class="card">${this._head("activity", t.activity)}${body}</div>`
  }
}

if (!customElements.get("zyvro-panel")) customElements.define("zyvro-panel", ZyvroPanel)
