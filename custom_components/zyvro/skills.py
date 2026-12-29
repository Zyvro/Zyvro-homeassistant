"""Les « skills » de l'API LLM : un mode d'emploi par domaine, chargé à la demande.

Le prompt système n'en donne qu'une ligne chacun ; l'agent appelle
`zyvro_skill(name)` pour lire le détail (actions, arguments, conseils) quand il
en a besoin. Ça garde le contexte d'un petit modèle presque vide le reste du temps.
"""

from __future__ import annotations

SESSIONS = """Skill 'sessions': the coding agents open in Studio. Tool: zyvro_sessions(action, ...).
States: working (busy), waiting (stopped to ask the user something on the Mac: a permission or a question), idle (finished, waits for an instruction), unknown.
Actions:
- list: all Macs, their sessions, states and last messages. Default action, no argument.
- read: session (session_id, session name or project name), turns (1-30, default 6). What the user asked and the agent answered.
- prompt: session, text, files (optional). Types the instruction into the agent and submits it. Pass the user's request faithfully, in their words.
  Files: those the user attached to their message are sent automatically. files also takes media ids (media-source://media_source/local/...) or paths in Home Assistant's media folder, for files the user points to. Studio saves them in the project (.zyvro/attachments/...) and adds their paths to the instruction.
- stop: session. Interrupts the agent (like Escape); the session stays open.
Rules:
- A session in state 'waiting' is NEVER answered from here (Studio refuses): tell the user to answer on the Mac.
- Only prompt or stop when the user asked for it.
- When you report an agent's answer, summarise it in one or two sentences unless asked for more."""

PROJECTS = """Skill 'projects': projects in Studio and starting or resuming agents. Tool: zyvro_projects(action, ...).
Actions:
- list: the projects open in Studio and the recent ones. Call it first to get exact project names.
- open: project. Opens a recent project (or brings an open one to the front).
- create: name, git (default true). Creates a NEW empty project folder inside the folder the user chose in Studio (Settings > Home Assistant), opens it, git init. list says new_projects_folder (null = not allowed: tell the user to choose one in Studio). Then use start to put an agent on it.
- start: project, then optional prompt (first instruction; the agent starts working on it), files (as in sessions prompt), harness (claude, codex, qwen, gemini… default is Studio's), name (tab name), model (only if the user named one). Starts a NEW agent in a new tab. It uses the permission level chosen in Studio.
- history: project. Earlier (closed) sessions of the project, most recent first, with their session_id.
- resume: session_id (from history). Reopens that earlier session with its conversation.
Rules: never create a project, start an agent or send a first instruction the user did not ask for. studio (optional) names the Mac when several are connected."""

BROWSER = """Skill 'browser': Studio's built-in browser on the Mac (visible tabs and headless pages). Tool: zyvro_browser(action, ...).
Pages come back as text with element refs like e12 ('snapshot'); act on them with click/type by ref. You cannot see images.
Actions and their arguments (view is optional everywhere: the last view used, or the only one):
- list: the views {view, title, url, headless}. view ids look like 'browser:3' (tab) or 'headless:1'.
- open: url, headless (true = invisible page that works without the screen; default false), view='new' to force a new one. Returns the view and a snapshot.
- navigate: url, or go = back | forward | reload; view.
- focus: view (required). Brings a visible tab to the front (headless views have no tab).
- close: view (required).
- snapshot: view, match (only lines containing this text). Re-reads the page; use match on big pages.
- click: ref (required), view.
- type: ref and text (required), submit=true to press Enter after, view.
- key: key (required: Enter, Tab, Escape, a…), modifiers ('Shift,Control'), view.
- scroll: ref (scroll it into view), or dy / dx in pixels (dy positive = down), view.
- mouse: op (move, click, double_click, right_click, down, up, drag, wheel) with x, y in page pixels; drag also to_x, to_y; wheel also dx / dy. Only when a ref does not work (canvas, games, maps).
  Aiming: page pixels are the grid labels that look gives you, use them as is. If you read x,y on another image, pass image_width (that image's width) and Studio converts. The reply says where the gesture really went (at) and the page size (viewport).
  A game drawn in a canvas has no text: snapshot shows nothing useful there, use look (ask for the positions you need) then mouse. A drag goes from x,y to to_x,to_y; for a slingshot/pull-back shot drag from the ball away from the target.
- screenshot: view, max_width, grid (true draws the coordinate grid). The image is at page scale when the page fits (scale 1); the reply gives viewport and scale. Saves a JPEG and returns its url (/local/zyvro/...); you cannot see it, just give the url to the user (use look to see it yourself).
- look: view, text (your question about the page, optional). A vision model looks at a screenshot of the page (with a grid in page pixels) and answers in words, positions as page x,y ready for mouse. Use it when the text snapshot is not enough (layout, images, canvas, colours, captchas, "what do you see").
- logs: view. Last console messages and failed requests.
- login: username (optional), submit (default true), view. Signs in on the page shown with a password the user imported into Studio: Studio finds the fields and types it, you never see it. Only works on the site it was saved for. Two-step sign-in (email first): call login on each step. Several accounts: the error lists the usernames, pass one.
Tips:
- Typical flow: open url -> read the snapshot -> click/type by ref -> read the new snapshot in the result.
- Refs change after the page changes: use the refs of the latest snapshot.
- Studio's browser has its own sign-ins. If a page asks to log in, use login. Never type a password yourself and never ask the user for one: if login says no password is saved, tell the user to import their sign-ins (and passwords) in Zyvro Studio, Settings > Browser, then reload the page. A code sent by SMS/email/app: ask the user for it.
- Open pages with headless=true unless the user asks to watch: the user is usually away from the Mac. A headless page keeps drawing with Studio minimized or the screen off; a visible tab draws nothing when another tab is in front or the Studio window is minimized, so screenshot/look fail on it ('not on screen'). Then reopen the same url headless (state such as a game in progress restarts).
- Only http and https pages are allowed. Running JavaScript is not available.
- Do not browse anywhere the user did not ask for.
- project (optional) picks the Studio window by project name; studio names the Mac when several are connected."""

SKILLS: dict[str, tuple[str, str]] = {
    "sessions": ("see what the coding agents are doing, read their answers, send them an instruction, interrupt them", SESSIONS),
    "projects": ("list/open/create projects, start a new agent, resume an earlier session", PROJECTS),
    "browser": ("drive Studio's browser: open pages, read, click, type, screenshot", BROWSER),
}


def catalogue() -> str:
    """Une ligne par skill, pour le prompt système."""
    return "\n".join(f"- {name}: {summary}" for name, (summary, _) in SKILLS.items())
