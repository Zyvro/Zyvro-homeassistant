# Zyvro Studio for Home Assistant

See and drive the coding agents (Claude Code, Codex…) running in
[Zyvro Studio](https://zyv.ro) on your Mac, from Home Assistant and from its
voice assistant.

Studio connects **to** Home Assistant, only when you turn it on: nothing listens
on the Mac, no port to open. It uses Home Assistant's own websocket, so it works
on your local network and, through Nabu Casa, from anywhere.

## What you get

- **A "Zyvro" page in the sidebar** (admins only): whether your Mac is
  connected and since when, its open projects, each agent session with its
  state and last message, the pages open in Studio's browser (on demand), the
  last image the assistant looked at with its question and answer, and the
  recent activity (connections, finished turns, waits, every command sent to
  Studio with its duration or its error), and the live state of the Zyvro
  entities. You can also act from it: type an instruction (with files) under
  any session, or start a new agent on an open or recent project. A session
  waiting for an answer on the Mac cannot be written to from here.
- **A device per Mac** with a *Connected* sensor.
- **A sensor per open agent tab**: `working`, `waiting` (it stopped on a
  permission or a question and needs you at the Mac), `idle` (finished), with
  the harness, model, project and last messages as attributes.
- **Events** for automations: `zyvro_turn_finished`, `zyvro_waiting`,
  `zyvro_session_opened`, `zyvro_session_closed`, `zyvro_studio_connected`,
  `zyvro_studio_disconnected`.
- **Files**: files sent with an instruction (from the panel, from the
  conversation when Home Assistant attaches them, or as `media-source://` ids /
  paths in the media folder) are saved by Studio in the session's project under
  `.zyvro/attachments/…` (git-ignored) and their paths are added to the
  instruction. Up to 10 files, 20 MB each, 40 MB in all. Note: in Home
  Assistant 2026.12 the Assist chat itself cannot attach files; AI Task can.
- **New projects**: choose a folder in Studio (Settings › Home Assistant ›
  New projects); the assistant (`zyvro_projects` action `create`) or
  `zyvro.create_project` can then create a project inside it, git init, open it.
- **Actions**: `zyvro.prompt` (type an instruction into a session and submit
  it, with optional `files`), `zyvro.create_project`, `zyvro.stop` (interrupt, like Escape), `zyvro.read` (latest exchanges,
  returned as a response), `zyvro.open_project` (open a recent project),
  `zyvro.start_session` (start a new agent in a project, with a first
  instruction if given), `zyvro.resume_session` (reopen a closed session),
  `zyvro.browser` (drive Studio's browser: open a page, read it as text, click,
  type, scroll, screenshot… see below).
- **An LLM API, "Zyvro Studio"**: tick it in your conversation agent's settings
  (Ollama, OpenAI, Anthropic, Google…) next to *Assist*, and the assistant can
  see your agents, read what they said and send them instructions, open
  projects, start or resume agents, and drive Studio's browser. It is organised
  in *skills* so it costs little context, see below.

## The LLM API: skills

Sending nine or more tool schemas on every turn eats the context of a small
model. The API therefore exposes only four tools and a short prompt:

| Tool | Role |
| --- | --- |
| `zyvro_skill(name)` | Returns a skill's instructions (actions, arguments, tips), only when the model asks. |
| `zyvro_sessions(action?, session?, text?, turns?)` | Skill `sessions`: `list` (default), `read`, `prompt`, `stop`. |
| `zyvro_projects(action, project?, prompt?, harness?, name?, model?, session_id?, studio?)` | Skill `projects`: `list`, `open`, `start`, `history`, `resume`. |
| `zyvro_browser(action, view?, url?, ref?, text?, x?, y?, …)` | Skill `browser`: `list`, `open`, `navigate`, `focus`, `close`, `snapshot`, `click`, `type`, `key`, `scroll`, `mouse`, `screenshot`, `look`, `logs`. |

The system prompt lists the skills in one line each, plus the sessions open right
now; the model calls `zyvro_skill("browser")` before first using the browser.
Errors say what to do next (missing argument, unknown action, which skill to
read). Home Assistant keeps an API's prompt and tools fixed across the turns of
a conversation (so providers can cache them), which is why the skills are
dispatcher tools rather than tools that appear after loading a skill.

**Vision.** A tool result in Home Assistant is JSON only: no image reaches the
conversation model that way. Images enter a model as attachments, which is what
the AI Task integration does. So the `look` action takes a screenshot, puts it
in the local media folder (`/media/zyvro/look-<16 hex>.jpg`, the last 5 kept),
and asks an AI Task entity that accepts images (`ai_task.generate_data` with the
image attached) to describe the page or answer the question given in `text`; the
conversation model gets that answer as text. Which entity: the integration's
options (*Configure* on the integration), else Home Assistant's preferred AI
Task entity, else the first one that accepts attachments.

The browser tool never returns images to the model. A `screenshot` is saved in
`/config/www/zyvro/` under an unguessable name (`shot-<16 hex>.jpg`, the last 5
are kept) and returned as a `/local/zyvro/…` url; `/local` is served by Home
Assistant without authentication, so treat those urls as secret-ish. Restart
Home Assistant once if `/config/www` did not exist before. Page snapshots are
text with element references (`e12`), capped at about 12000 characters.

A new agent always uses the permission level chosen in Studio, never one picked
from Home Assistant, and only projects already open or in Studio's recent list
can be opened.

An agent that waits for a permission or a question is never answered from Home
Assistant: Studio refuses to type into it, you answer on the Mac.

## Install

1. Copy `custom_components/zyvro` into your Home Assistant `config/custom_components/`
   (or add this repository to HACS as a custom integration), then restart Home Assistant.
2. *Settings › Devices & services › Add integration › Zyvro Studio*. There is nothing to fill in.
3. In Zyvro Studio: *Settings › Home Assistant*, enter your local and Nabu Casa
   addresses, *Sign in with Home Assistant* (an administrator account), then *Connect*.
4. Optional: in your voice assistant (*Settings › Voice assistants › your agent ›
   conversation agent options*), tick **Zyvro Studio** under the LLM APIs.

Studio appears in your Home Assistant profile under *Refresh tokens* as
`https://zyv.ro/studio/homeassistant`; deleting it there revokes its access.

## Example automation

```yaml
triggers:
  - trigger: event
    event_type: zyvro_turn_finished
actions:
  - action: notify.mobile_app_phone
    data:
      title: "{{ trigger.event.data.name }} finished"
      message: "{{ trigger.event.data.last_agent_message[:200] }}"
```

## Protocol (version 1)

Studio authenticates on `/api/websocket` like any client, then:

| Message | Direction | Meaning |
| --- | --- | --- |
| `zyvro/connect` `{protocol, studio: {id, name, version}}` | Studio → HA | Subscribe. Commands arrive as events of this subscription. |
| `zyvro/state` `{projects, sessions}` | Studio → HA | Full state, sent when it changes. |
| event `{command, cmd_id, args}` | HA → Studio | `prompt {session_id, text, files?}`, `create_project {name, git?}`, `stop {session_id}`, `read {session_id, turns}`, `projects {}`, `open_project {project}`, `history {project}`, `start_session {project, harness?, model?, prompt?, name?, files?}` (files: `[{name, mime, data base64}]`), `resume_session {session_id}`, `browser {action, view?, project?, …}` (answers within 60 s; `action` is one of `list`, `open`, `navigate`, `focus`, `close`, `snapshot`, `click`, `type`, `key`, `scroll`, `mouse`, `screenshot`, `logs`, (arguments per action: see the Studio browser protocol); a screenshot comes back as base64 JPEG and Home Assistant stores it). |
| `zyvro/reply` `{cmd_id, ok, result?, error?}` | Studio → HA | The answer to a command. |

All commands require an administrator: typing into an agent runs things
on the Mac.
