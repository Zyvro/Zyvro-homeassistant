"""L'API LLM « Zyvro Studio » : ce que l'agent de Home Assistant peut faire.

Elle se coche dans les réglages d'un agent de conversation (Ollama, OpenAI,
Anthropic…), à côté de « Assist ». Pour ne pas manger le contexte d'un petit
modèle, elle est rangée en *skills* :

- le prompt système ne les liste qu'en une ligne chacun ;
- `zyvro_skill(name)` rend le mode d'emploi d'un skill, à la demande ;
- chaque skill s'exécute par UN seul outil, `zyvro_sessions`, `zyvro_projects`,
  `zyvro_browser`, qui prend une `action` et des arguments à plat.

Pourquoi des outils « dispatcher » plutôt que des outils qui apparaissent après
`zyvro_skill` : Home Assistant garde l'instance d'API (prompt et outils) figée
entre les tours d'une conversation, pour que les fournisseurs puissent la mettre
en cache (voir `ChatLog.async_provide_llm_data`), et `LLMContext` ne porte pas
l'identifiant de la conversation. On ne peut donc pas faire varier les outils
proprement d'un tour à l'autre.
"""

from __future__ import annotations

from typing import Any

try:  # Home Assistant 2026.12+ a remplacé voluptuous par probatio
    import probatio as vol
except ImportError:  # pragma: no cover
    import voluptuous as vol  # type: ignore[no-redef]

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import llm

from . import attachments, browser
from .const import DOMAIN
from .hub import ZyvroHub
from .skills import SKILLS, catalogue

API_ID = DOMAIN

PROMPT = """Zyvro Studio: you can see and drive the coding agents (Claude Code, Codex…) and the browser that run on the user's Mac.
Skills (call zyvro_skill(name) to read how to use one before its first use):
{skills}
Tools: zyvro_sessions (action defaults to list), zyvro_projects, zyvro_browser. Each takes an action plus arguments, described by its skill.
Rules:
- An agent in state 'waiting' stopped to ask the user something on the Mac: never answer it from here, tell the user.
- Never send an instruction, start an agent or open a page the user did not ask for.
- Summarise an agent's answer in one or two sentences unless asked for more."""

HARNESSES = [
    "claude", "codex", "qwen", "mimo", "gemini", "copilot", "opencode", "aider", "amp", "crush", "iflow",
    "auggie", "kilo", "cline", "qoder", "continue", "grok", "cursor", "goose", "droid", "openhands",
]

SESSION_ACTIONS = ["list", "read", "prompt", "stop"]
PROJECT_ACTIONS = ["list", "open", "create", "start", "history", "resume"]

# Le temps d'une commande qui porte des fichiers : Studio les écrit avant de
# répondre, et 40 Mo passent par Nabu Casa quand le Mac n'est pas à la maison.
FILES_TIMEOUT = 120


def _hub(hass: HomeAssistant) -> ZyvroHub:
    hub: ZyvroHub | None = hass.data.get(DOMAIN)
    if hub is None:
        raise HomeAssistantError("The Zyvro Studio integration is not loaded.")
    return hub


def _ok(data: dict[str, Any]) -> llm.ToolResult:
    return llm.ToolResult(data=data)


def _fail(err: Exception, skill: str | None = None) -> llm.ToolResult:
    message = str(err)
    if skill:
        message += f" (call zyvro_skill('{skill}') for the actions and their arguments)"
    return llm.ToolResult(data={"error": message}, error=True)


def _bad_action(action: Any, actions: list[str], skill: str) -> llm.ToolResult:
    return _fail(HomeAssistantError(f"Unknown action {action!r}; use one of: {', '.join(actions)}."), skill)


class SkillTool(llm.Tool):
    name = "zyvro_skill"
    title = "Read a Zyvro skill"
    description = "Read how to use a Zyvro skill. Call it before using that skill's tool."
    parameters = vol.Schema({vol.Required("name"): vol.In(list(SKILLS))})
    annotations = llm.ToolAnnotations(read_only=True, destructive=False, idempotent=True, open_world=False)
    integration = DOMAIN

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> llm.ToolResult:
        name = str(tool_input.tool_args.get("name") or "").strip().casefold()
        if name.startswith("zyvro_"):
            name = name.removeprefix("zyvro_")
        if name not in SKILLS:
            return _fail(HomeAssistantError(f"No skill named {name!r}. Skills: {', '.join(SKILLS)}."))
        return _ok({"skill": name, "instructions": SKILLS[name][1]})


class SessionsTool(llm.Tool):
    name = "zyvro_sessions"
    title = "Zyvro agent sessions"
    description = "Coding-agent sessions in Studio (action defaults to list). See skill 'sessions'."
    parameters = vol.Schema(
        {
            vol.Optional("action"): vol.In(SESSION_ACTIONS),
            vol.Optional("session"): str,
            vol.Optional("text"): str,
            vol.Optional("turns"): int,
            vol.Optional("files"): [str],
        }
    )
    annotations = llm.ToolAnnotations(read_only=False, destructive=True, idempotent=False, open_world=True)
    integration = DOMAIN

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> llm.ToolResult:
        args = tool_input.tool_args
        action = str(args.get("action") or "list").strip().casefold()
        try:
            hub = _hub(hass)
            if action == "list":
                return _ok(self._list(hub))
            if action not in SESSION_ACTIONS:
                return _bad_action(action, SESSION_ACTIONS, "sessions")
            studio, session = hub.find_session(str(args.get("session") or ""))
            if action == "read":
                turns = max(1, min(30, int(args.get("turns") or 6)))
                result = await hub.command(studio, "read", {"session_id": session.id, "turns": turns})
                return _ok({"session": session.summary(), "transcript": result})
            if action == "prompt":
                text = str(args.get("text") or "").strip()
                # Les fichiers du message de la personne (s'il en a joint) et
                # ceux que le modèle nomme : ils partent avec la consigne.
                files = await attachments.collect(hass, attachments.media_list(args.get("files")))
                if not text and not files:
                    raise HomeAssistantError("The instruction ('text') is empty.")
                payload = {"session_id": session.id, "text": text, **({"files": files} if files else {})}
                result = await hub.command(studio, "prompt", payload, timeout=FILES_TIMEOUT if files else 20)
                return _ok({"sent": True, "session": session.name, "files_sent": len(files), "note": "The agent received it; its state will turn to working.", **(result or {})})
            await hub.command(studio, "stop", {"session_id": session.id})
            return _ok({"stopped": True, "session": session.name})
        except (HomeAssistantError, ValueError, TypeError) as err:
            return _fail(err, "sessions")

    @staticmethod
    def _list(hub: ZyvroHub) -> dict[str, Any]:
        studios = [
            {
                "studio": studio.name,
                "connected": studio.connected,
                "projects": [p["name"] for p in studio.projects],
                "sessions": [s.summary() for s in studio.sessions.values()] if studio.connected else [],
            }
            for studio in hub.studios.values()
        ]
        if not studios:
            return {"studios": [], "note": "No Zyvro Studio has connected yet."}
        return {"studios": studios}


class ProjectsTool(llm.Tool):
    name = "zyvro_projects"
    title = "Zyvro projects"
    description = "Studio projects and new agents. See skill 'projects'."
    parameters = vol.Schema(
        {
            vol.Required("action"): vol.In(PROJECT_ACTIONS),
            vol.Optional("project"): str,
            vol.Optional("prompt"): str,
            vol.Optional("harness"): str,
            vol.Optional("name"): str,
            vol.Optional("model"): str,
            vol.Optional("session_id"): str,
            vol.Optional("git"): bool,
            vol.Optional("files"): [str],
            vol.Optional("studio"): str,
        }
    )
    annotations = llm.ToolAnnotations(read_only=False, destructive=True, idempotent=False, open_world=True)
    integration = DOMAIN

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> llm.ToolResult:
        args = tool_input.tool_args
        action = str(args.get("action") or "").strip().casefold()
        if action not in PROJECT_ACTIONS:
            return _bad_action(args.get("action"), PROJECT_ACTIONS, "projects")
        project = str(args.get("project") or "").strip()
        if action in ("open", "start", "history") and not project:
            return _fail(HomeAssistantError(f"Action '{action}' needs 'project' (a name from action list)."), "projects")
        if action == "create" and not (str(args.get("name") or "").strip() or project):
            return _fail(HomeAssistantError("Action 'create' needs 'name' (the new project's folder name)."), "projects")
        if action == "resume" and not str(args.get("session_id") or "").strip():
            return _fail(HomeAssistantError("Action 'resume' needs 'session_id' (from action history)."), "projects")
        try:
            hub = _hub(hass)
            studio = hub.studio_for(str(args.get("studio") or "") or None)
            if action == "list":
                return _ok(await hub.command(studio, "projects", {}))
            if action == "open":
                return _ok(await hub.command(studio, "open_project", {"project": project}))
            if action == "create":
                name = str(args.get("name") or project).strip()
                return _ok(await hub.command(studio, "create_project", {"name": name, "git": args.get("git", True) is not False}, timeout=60))
            if action == "history":
                return _ok(await hub.command(studio, "history", {"project": project}))
            if action == "resume":
                return _ok(await hub.command(studio, "resume_session", {"session_id": str(args["session_id"]).strip()}, timeout=90))
            harness = str(args.get("harness") or "").strip().casefold()
            if harness and harness not in HARNESSES:
                raise HomeAssistantError(f"Unknown harness {harness!r}; use one of: {', '.join(HARNESSES)}.")
            files = await attachments.collect(hass, attachments.media_list(args.get("files")))
            start = {"project": project, "harness": harness, "prompt": args.get("prompt"), "name": args.get("name"), "model": args.get("model"), "files": files}
            return _ok(await hub.command(studio, "start_session", {k: v for k, v in start.items() if v}, timeout=90 + (FILES_TIMEOUT if files else 0)))
        except HomeAssistantError as err:
            return _fail(err, "projects")


class BrowserTool(llm.Tool):
    name = "zyvro_browser"
    title = "Zyvro browser"
    description = "Studio's browser on the Mac; action look lets you see a page. Call zyvro_skill('browser') first for the actions and arguments."
    parameters = vol.Schema(
        {
            vol.Required("action"): vol.In(browser.ACTIONS),
            vol.Optional("view"): str,
            vol.Optional("url"): str,
            vol.Optional("go"): str,
            vol.Optional("ref"): str,
            vol.Optional("text"): str,
            vol.Optional("submit"): bool,
            vol.Optional("key"): str,
            vol.Optional("modifiers"): str,
            vol.Optional("match"): str,
            vol.Optional("headless"): bool,
            vol.Optional("op"): str,
            vol.Optional("x"): int,
            vol.Optional("y"): int,
            vol.Optional("to_x"): int,
            vol.Optional("to_y"): int,
            vol.Optional("dx"): int,
            vol.Optional("dy"): int,
            vol.Optional("max_width"): int,
            vol.Optional("image_width"): int,
            vol.Optional("grid"): bool,
            vol.Optional("username"): str,
            vol.Optional("project"): str,
            vol.Optional("studio"): str,
        }
    )
    annotations = llm.ToolAnnotations(read_only=False, destructive=True, idempotent=False, open_world=True)
    integration = DOMAIN

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> llm.ToolResult:
        args = tool_input.tool_args
        try:
            from . import vision_option

            result = await browser.run(
                hass, _hub(hass), str(args.get("studio") or "") or None, args, llm_context.context, vision_option(hass)
            )
        except HomeAssistantError as err:
            return _fail(err, "browser")
        if not isinstance(result, dict):
            result = {"result": result}
        result.pop("path", None)
        return _ok(result)


class ZyvroAPI(llm.API):
    """L'API que l'on coche dans un agent de conversation."""

    async def async_get_api_instance(self, llm_context: llm.LLMContext) -> llm.APIInstance:
        hub: ZyvroHub | None = self.hass.data.get(DOMAIN)
        lines = [PROMPT.format(skills=catalogue())]
        sessions = hub.all_sessions() if hub else []
        if sessions:
            lines.append("Sessions open right now:")
            lines.extend(
                f"- '{s.name}' ({s.harness}, project {s.project_name or s.project}) on {st.name}: {s.state} [session_id {s.id}]"
                for st, s in sessions
            )
        else:
            lines.append("No Zyvro Studio is connected right now.")
        return llm.APIInstance(
            api=self,
            api_prompt="\n".join(lines),
            llm_context=llm_context,
            tools=[SkillTool(), SessionsTool(), ProjectsTool(), BrowserTool()],
        )
