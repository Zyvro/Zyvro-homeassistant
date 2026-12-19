# Zyvro Studio for Home Assistant

See and drive the coding agents (Claude Code, Codex…) running in
[Zyvro Studio](https://zyv.ro) on your Mac, from Home Assistant and from its
voice assistant.

Studio connects **to** Home Assistant, only when you turn it on: nothing listens
on the Mac, no port to open. It uses Home Assistant's own websocket, so it works
on your local network and, through Nabu Casa, from anywhere.

## What you get

- **A device per Mac** with a *Connected* sensor.
- **A sensor per open agent tab**: `working`, `waiting` (it stopped on a
  permission or a question and needs you at the Mac), `idle` (finished), with
  the harness, model, project and last messages as attributes.
- **Events** for automations: `zyvro_turn_finished`, `zyvro_waiting`,
  `zyvro_session_opened`, `zyvro_session_closed`, `zyvro_studio_connected`,
  `zyvro_studio_disconnected`.
- **Actions**: `zyvro.prompt` (type an instruction into a session and submit
  it), `zyvro.stop` (interrupt, like Escape), `zyvro.read` (latest exchanges,
  returned as a response), `zyvro.open_project` (open a recent project),
  `zyvro.start_session` (start a new agent in a project, with a first
  instruction if given), `zyvro.resume_session` (reopen a closed session).
- **An LLM API, "Zyvro Studio"**: tick it in your conversation agent's settings
  (Ollama, OpenAI, Anthropic, Google…) next to *Assist*, and the assistant can
  list your agents, read what they said and send them instructions, list your
  open and recent projects, open one, start a new agent in it, or resume an
  earlier session.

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
| event `{command, cmd_id, args}` | HA → Studio | `prompt {session_id, text}`, `stop {session_id}`, `read {session_id, turns}`, `projects {}`, `open_project {project}`, `history {project}`, `start_session {project, harness?, model?, prompt?, name?}`, `resume_session {session_id}`. |
| `zyvro/reply` `{cmd_id, ok, result?, error?}` | Studio → HA | The answer to a command. |

All commands require an administrator: typing into an agent runs things
on the Mac.
