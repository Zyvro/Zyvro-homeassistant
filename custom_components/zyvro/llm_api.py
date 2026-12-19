"""L'API LLM « Zyvro Studio » : ce que l'agent de Home Assistant peut faire.

Elle se coche dans les réglages d'un agent de conversation (Ollama, OpenAI,
Anthropic…), à côté de « Assist ». L'agent reçoit alors quatre outils : voir
les sessions d'agent ouvertes dans Studio, relire ce qu'une session a dit, lui
écrire, et l'interrompre.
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

from .const import DOMAIN
from .hub import ZyvroHub

API_ID = DOMAIN

PROMPT = """You can see and drive the coding agents (Claude Code, Codex, …) that run in Zyvro Studio on the user's Mac.
Each open agent is a session with a state:
- working: the agent is busy on the last instruction;
- waiting: the agent stopped to ask something on the Mac (a permission, a question) and needs the user there;
- idle: the agent finished and waits for its next instruction;
- unknown: Studio cannot tell.
Use zyvro_list_sessions to know what runs, zyvro_read_session to tell the user what an agent said or did,
zyvro_prompt_session to send an agent an instruction (pass the user's request faithfully, in their words),
and zyvro_stop_session to interrupt one.
To work on another project: zyvro_list_projects (open and recent ones), zyvro_open_project to open it in Studio,
zyvro_start_session to start a new agent in it (optionally with a first instruction), and
zyvro_list_closed_sessions then zyvro_resume_session to bring back an earlier session.
Never send an instruction or start an agent the user did not ask for.
When you report an agent's answer, summarise it in one or two sentences unless asked for more."""


def _hub(hass: HomeAssistant) -> ZyvroHub:
    hub: ZyvroHub | None = hass.data.get(DOMAIN)
    if hub is None:
        raise HomeAssistantError("The Zyvro Studio integration is not loaded.")
    return hub


def _ok(data: dict[str, Any]) -> llm.ToolResult:
    return llm.ToolResult(data=data)


def _fail(err: Exception) -> llm.ToolResult:
    return llm.ToolResult(data={"error": str(err)}, error=True)


class ListSessionsTool(llm.Tool):
    name = "zyvro_list_sessions"
    title = "List Zyvro agent sessions"
    description = "List the Macs running Zyvro Studio and the coding-agent sessions open on them, with their state and last message."
    parameters = vol.Schema({})
    annotations = llm.ToolAnnotations(read_only=True, destructive=False, idempotent=True, open_world=False)
    integration = DOMAIN

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> llm.ToolResult:
        hub = _hub(hass)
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
            return _ok({"studios": [], "note": "No Zyvro Studio has connected yet."})
        return _ok({"studios": studios})


class ReadSessionTool(llm.Tool):
    name = "zyvro_read_session"
    title = "Read a Zyvro agent session"
    description = "Read the latest exchanges of a coding-agent session (what the user asked, what the agent answered, which tools it used)."
    parameters = vol.Schema(
        {
            vol.Required("session", description="The session_id, or the session or project name."): str,
            vol.Optional("turns", description="How many recent exchanges to read (default 6, at most 30)."): int,
        }
    )
    annotations = llm.ToolAnnotations(read_only=True, destructive=False, idempotent=True, open_world=False)
    integration = DOMAIN

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> llm.ToolResult:
        hub = _hub(hass)
        try:
            studio, session = hub.find_session(tool_input.tool_args.get("session", ""))
            turns = max(1, min(30, int(tool_input.tool_args.get("turns") or 6)))
            result = await hub.command(studio, "read", {"session_id": session.id, "turns": turns})
        except (HomeAssistantError, ValueError) as err:
            return _fail(err)
        return _ok({"session": session.summary(), "transcript": result})


class PromptSessionTool(llm.Tool):
    name = "zyvro_prompt_session"
    title = "Send an instruction to a Zyvro agent"
    description = "Type an instruction into a coding-agent session and submit it, as if the user typed it in Zyvro Studio."
    parameters = vol.Schema(
        {
            vol.Required("session", description="The session_id, or the session or project name."): str,
            vol.Required("text", description="The instruction to send to the agent."): str,
        }
    )
    annotations = llm.ToolAnnotations(read_only=False, destructive=True, idempotent=False, open_world=True)
    integration = DOMAIN

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> llm.ToolResult:
        hub = _hub(hass)
        try:
            studio, session = hub.find_session(tool_input.tool_args.get("session", ""))
            text = str(tool_input.tool_args.get("text") or "").strip()
            if not text:
                raise HomeAssistantError("The instruction is empty.")
            result = await hub.command(studio, "prompt", {"session_id": session.id, "text": text})
        except HomeAssistantError as err:
            return _fail(err)
        return _ok({"sent": True, "session": session.name, "note": "The agent received it; its state will turn to working.", **(result or {})})


class StopSessionTool(llm.Tool):
    name = "zyvro_stop_session"
    title = "Interrupt a Zyvro agent"
    description = "Interrupt what a coding-agent session is doing (like pressing Escape in it). The session stays open."
    parameters = vol.Schema(
        {vol.Required("session", description="The session_id, or the session or project name."): str}
    )
    annotations = llm.ToolAnnotations(read_only=False, destructive=True, idempotent=True, open_world=False)
    integration = DOMAIN

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> llm.ToolResult:
        hub = _hub(hass)
        try:
            studio, session = hub.find_session(tool_input.tool_args.get("session", ""))
            await hub.command(studio, "stop", {"session_id": session.id})
        except HomeAssistantError as err:
            return _fail(err)
        return _ok({"stopped": True, "session": session.name})


HARNESSES = [
    "claude", "codex", "qwen", "mimo", "gemini", "copilot", "opencode", "aider", "amp", "crush", "iflow",
    "auggie", "kilo", "cline", "qoder", "continue", "grok", "cursor", "goose", "droid", "openhands",
]

PROJECT = vol.Required("project", description="The project's name or path, from zyvro_list_projects.")


class ListProjectsTool(llm.Tool):
    name = "zyvro_list_projects"
    title = "List Zyvro projects"
    description = "List the projects open in Zyvro Studio and the recently opened ones that can be reopened."
    parameters = vol.Schema({})
    annotations = llm.ToolAnnotations(read_only=True, destructive=False, idempotent=True, open_world=False)
    integration = DOMAIN

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> llm.ToolResult:
        hub = _hub(hass)
        try:
            return _ok(await hub.command(hub.studio_for(), "projects", {}))
        except HomeAssistantError as err:
            return _fail(err)


class OpenProjectTool(llm.Tool):
    name = "zyvro_open_project"
    title = "Open a Zyvro project"
    description = "Open a recent project in Zyvro Studio on the Mac (or bring it to the front if it is already open)."
    parameters = vol.Schema({PROJECT: str})
    annotations = llm.ToolAnnotations(read_only=False, destructive=False, idempotent=True, open_world=False)
    integration = DOMAIN

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> llm.ToolResult:
        hub = _hub(hass)
        try:
            return _ok(await hub.command(hub.studio_for(), "open_project", {"project": tool_input.tool_args.get("project", "")}))
        except HomeAssistantError as err:
            return _fail(err)


class StartSessionTool(llm.Tool):
    name = "zyvro_start_session"
    title = "Start a Zyvro agent"
    description = (
        "Start a new coding-agent session in a project (opening the project if needed), in a new tab of Zyvro Studio. "
        "With a prompt, the agent starts working on it right away. It uses the permission level chosen in Studio."
    )
    parameters = vol.Schema(
        {
            PROJECT: str,
            vol.Optional("harness", description="Which agent: claude (default in Studio), codex, qwen, gemini…"): vol.In(HARNESSES),
            vol.Optional("prompt", description="The first instruction for the agent. Leave empty to just open it."): str,
            vol.Optional("name", description="A short name for the session tab."): str,
            vol.Optional("model", description="A model name, only if the user asked for one."): str,
        }
    )
    annotations = llm.ToolAnnotations(read_only=False, destructive=True, idempotent=False, open_world=True)
    integration = DOMAIN

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> llm.ToolResult:
        hub = _hub(hass)
        args = {k: v for k, v in tool_input.tool_args.items() if k in ("project", "harness", "prompt", "name", "model") and v}
        try:
            return _ok(await hub.command(hub.studio_for(), "start_session", args, timeout=90))
        except HomeAssistantError as err:
            return _fail(err)


class ListClosedSessionsTool(llm.Tool):
    name = "zyvro_list_closed_sessions"
    title = "List earlier Zyvro agent sessions"
    description = "List the earlier (closed) agent sessions of a project, most recent first, so one can be resumed."
    parameters = vol.Schema({PROJECT: str})
    annotations = llm.ToolAnnotations(read_only=True, destructive=False, idempotent=True, open_world=False)
    integration = DOMAIN

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> llm.ToolResult:
        hub = _hub(hass)
        try:
            return _ok(await hub.command(hub.studio_for(), "history", {"project": tool_input.tool_args.get("project", "")}))
        except HomeAssistantError as err:
            return _fail(err)


class ResumeSessionTool(llm.Tool):
    name = "zyvro_resume_session"
    title = "Resume a Zyvro agent session"
    description = "Reopen an earlier agent session (from zyvro_list_closed_sessions) in a tab of Zyvro Studio, with its conversation."
    parameters = vol.Schema({vol.Required("session_id", description="The session_id from zyvro_list_closed_sessions."): str})
    annotations = llm.ToolAnnotations(read_only=False, destructive=False, idempotent=True, open_world=False)
    integration = DOMAIN

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> llm.ToolResult:
        hub = _hub(hass)
        try:
            return _ok(await hub.command(hub.studio_for(), "resume_session", {"session_id": tool_input.tool_args.get("session_id", "")}, timeout=90))
        except HomeAssistantError as err:
            return _fail(err)


class ZyvroAPI(llm.API):
    """L'API que l'on coche dans un agent de conversation."""

    async def async_get_api_instance(self, llm_context: llm.LLMContext) -> llm.APIInstance:
        hub: ZyvroHub | None = self.hass.data.get(DOMAIN)
        lines = [PROMPT]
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
            tools=[
                ListSessionsTool(),
                ReadSessionTool(),
                PromptSessionTool(),
                StopSessionTool(),
                ListProjectsTool(),
                OpenProjectTool(),
                StartSessionTool(),
                ListClosedSessionsTool(),
                ResumeSessionTool(),
            ],
        )
