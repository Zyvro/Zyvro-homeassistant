"""Le hub : les Studio connectés, leurs sessions d'agent, et les commandes.

Studio se connecte à Home Assistant, jamais l'inverse : rien n'écoute sur le
Mac. Il ouvre le websocket de Home Assistant avec un jeton, s'abonne par
`zyvro/connect`, puis envoie son état complet (`zyvro/state`) à chaque fois
qu'il change. Les commandes que Home Assistant veut lui faire passer (écrire
dans une session, l'interrompre, relire ce que l'agent a dit) voyagent en sens
inverse, comme des événements de cet abonnement ; Studio répond par
`zyvro/reply` avec l'identifiant de la commande.

Ce module ne connaît ni les entités ni le LLM : il tient l'état, compare deux
états successifs pour tirer les événements (un tour fini, une attente), et
prévient les plateformes par le dispatcher.
"""

from __future__ import annotations

import asyncio
from collections import deque
from dataclasses import dataclass, field
import logging
import time
from typing import Any
import uuid

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers.dispatcher import async_dispatcher_send

from .const import (
    COMMAND_TIMEOUT,
    EVENT_SESSION_CLOSED,
    EVENT_SESSION_OPENED,
    EVENT_STUDIO_CONNECTED,
    EVENT_STUDIO_DISCONNECTED,
    EVENT_TURN_FINISHED,
    EVENT_WAITING,
    SIGNAL_PANEL,
    SIGNAL_UPDATE,
    STATES,
)

_LOGGER = logging.getLogger(__name__)

# Un texte qui part sur le bus ou vers le LLM : borné, un message d'agent peut
# faire des pages.
MAX_TEXT = 2000


def _text(value: Any, limit: int = MAX_TEXT) -> str:
    if not isinstance(value, str):
        return ""
    value = value.strip()
    return value if len(value) <= limit else value[: limit - 1] + "…"


@dataclass
class Session:
    """Une session d'agent ouverte dans Studio (un onglet terminal)."""

    id: str
    name: str
    harness: str
    model: str | None
    project: str
    project_name: str
    state: str
    last_user: str
    last_assistant: str
    updated_at: str | None
    # Tâches de fond (sous-agents, commandes) encore en cours : la session est
    # « working » tant qu'il en reste, même son tour fini.
    background: int = 0

    @classmethod
    def from_wire(cls, raw: dict[str, Any]) -> Session | None:
        sid = raw.get("id")
        if not isinstance(sid, str) or not sid:
            return None
        state = raw.get("state")
        return cls(
            id=sid,
            name=_text(raw.get("name"), 120) or sid[:8],
            harness=_text(raw.get("harness"), 40) or "agent",
            model=_text(raw.get("model"), 120) or None,
            project=_text(raw.get("project"), 500),
            project_name=_text(raw.get("project_name"), 120),
            state=state if state in STATES else "unknown",
            last_user=_text(raw.get("last_user")),
            last_assistant=_text(raw.get("last_assistant")),
            updated_at=raw.get("updated_at") if isinstance(raw.get("updated_at"), str) else None,
            background=raw.get("background") if isinstance(raw.get("background"), int) and raw.get("background") > 0 else 0,
        )

    def summary(self) -> dict[str, Any]:
        """Ce qu'on donne au LLM et aux événements."""
        return {
            "session_id": self.id,
            "name": self.name,
            "harness": self.harness,
            "model": self.model,
            "project": self.project_name or self.project,
            "state": self.state,
            "last_user_message": self.last_user,
            "last_agent_message": self.last_assistant,
            "background_tasks": self.background,
        }


@dataclass
class Studio:
    """Un Studio connecté (un Mac)."""

    id: str
    name: str
    version: str
    connection: websocket_api.ActiveConnection | None
    subscription: int
    connected: bool = True
    connected_at: float = field(default_factory=time.time)
    disconnected_at: float | None = None
    projects: list[dict[str, str]] = field(default_factory=list)
    sessions: dict[str, Session] = field(default_factory=dict)
    # Le premier état reçu après la connexion sert de référence : il ne tire
    # aucun événement, sinon chaque reconnexion annoncerait « tour fini » pour
    # toutes les sessions au repos.
    primed: bool = False


class ZyvroHub:
    """Tous les Studio connus de cette instance de Home Assistant."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.studios: dict[str, Studio] = {}
        self._pending: dict[str, asyncio.Future[Any]] = {}
        # Ce qui s'est passé récemment, pour le panneau : connexions, tours
        # finis, attentes, et chaque commande envoyée à Studio (par l'assistant,
        # une automatisation ou une action). Borné : c'est un coup d'œil, pas
        # un journal — le journal de Home Assistant garde le reste.
        self.activity: deque[dict[str, Any]] = deque(maxlen=40)
        # La dernière image demandée par l'assistant (capture ou look).
        self.last_image: dict[str, Any] | None = None

    @callback
    def note(self, kind: str, studio: str = "", ok: bool = True, **fields: Any) -> None:
        """Une ligne d'activité. Structurée : c'est le panneau qui la met en mots, dans sa langue."""
        clean = {k: (_text(v, 300) if isinstance(v, str) else v) for k, v in fields.items()}
        self.activity.appendleft({"at": time.time(), "kind": kind, "studio": studio, "ok": ok, **clean})
        # Un signal à part : une commande n'a rien changé aux capteurs, seul le
        # panneau veut le savoir.
        async_dispatcher_send(self.hass, SIGNAL_PANEL)

    # ---- connexion ------------------------------------------------------

    @callback
    def attach(
        self,
        connection: websocket_api.ActiveConnection,
        subscription: int,
        info: dict[str, Any],
    ) -> Studio:
        sid = _text(info.get("id"), 80) or str(uuid.uuid4())
        name = _text(info.get("name"), 80) or "Zyvro Studio"
        version = _text(info.get("version"), 40)
        previous = self.studios.get(sid)
        studio = Studio(
            id=sid,
            name=name,
            version=version,
            connection=connection,
            subscription=subscription,
        )
        # Le même Mac qui se reconnecte (réseau changé, Nabu Casa après le
        # local) : on garde ses sessions connues jusqu'au premier état, pour
        # que les entités ne disparaissent pas une seconde.
        if previous is not None:
            studio.sessions = previous.sessions
            studio.projects = previous.projects
        self.studios[sid] = studio
        self.note("connected", name, version=version)
        self.hass.bus.async_fire(EVENT_STUDIO_CONNECTED, {"studio_id": sid, "name": name})
        _LOGGER.info("Zyvro Studio %s (%s) connected", name, version)
        async_dispatcher_send(self.hass, SIGNAL_UPDATE, sid)
        return studio

    @callback
    def detach(self, studio: Studio) -> None:
        # Une connexion plus récente du même Mac l'a déjà remplacé : la vieille
        # qui se ferme ne doit pas le marquer déconnecté.
        if self.studios.get(studio.id) is not studio:
            return
        studio.connected = False
        studio.connection = None
        studio.disconnected_at = time.time()
        self.note("disconnected", studio.name, ok=False)
        for key, future in list(self._pending.items()):
            if key.startswith(f"{studio.id}:") and not future.done():
                future.set_exception(HomeAssistantError("Zyvro Studio disconnected"))
        self.hass.bus.async_fire(EVENT_STUDIO_DISCONNECTED, {"studio_id": studio.id, "name": studio.name})
        _LOGGER.info("Zyvro Studio %s disconnected", studio.name)
        async_dispatcher_send(self.hass, SIGNAL_UPDATE, studio.id)

    def by_connection(self, connection: websocket_api.ActiveConnection) -> Studio | None:
        for studio in self.studios.values():
            if studio.connection is connection and studio.connected:
                return studio
        return None

    # ---- état -----------------------------------------------------------

    @callback
    def update_state(self, studio: Studio, payload: dict[str, Any]) -> None:
        sessions: dict[str, Session] = {}
        for raw in payload.get("sessions") or []:
            if isinstance(raw, dict) and (session := Session.from_wire(raw)):
                sessions[session.id] = session
        projects = [
            {"path": _text(p.get("path"), 500), "name": _text(p.get("name"), 120)}
            for p in payload.get("projects") or []
            if isinstance(p, dict)
        ]

        if studio.primed:
            self._fire_transitions(studio, studio.sessions, sessions)
        studio.primed = True
        studio.sessions = sessions
        studio.projects = projects
        async_dispatcher_send(self.hass, SIGNAL_UPDATE, studio.id)

    def _fire_transitions(
        self, studio: Studio, before: dict[str, Session], after: dict[str, Session]
    ) -> None:
        base = {"studio_id": studio.id, "studio": studio.name}
        for sid, session in after.items():
            old = before.get(sid)
            data = {**base, **session.summary()}
            if old is None:
                self.note("session_opened", studio.name, name=session.name, project=session.project_name or session.harness)
                self.hass.bus.async_fire(EVENT_SESSION_OPENED, data)
                continue
            if old.state in ("working", "waiting") and session.state == "idle":
                self.note("turn_finished", studio.name, name=session.name)
                self.hass.bus.async_fire(EVENT_TURN_FINISHED, data)
            elif old.state != "waiting" and session.state == "waiting":
                self.note("waiting", studio.name, ok=False, name=session.name)
                self.hass.bus.async_fire(EVENT_WAITING, data)
        for sid, old in before.items():
            if sid not in after:
                self.note("session_closed", studio.name, name=old.name)
                self.hass.bus.async_fire(EVENT_SESSION_CLOSED, {**base, **old.summary()})

    # ---- recherche ------------------------------------------------------

    def all_sessions(self) -> list[tuple[Studio, Session]]:
        return [
            (studio, session)
            for studio in self.studios.values()
            if studio.connected
            for session in studio.sessions.values()
        ]

    def find_session(self, query: str) -> tuple[Studio, Session]:
        """La session que désigne `query` : son id, son entité, ou son nom.

        Le LLM parle de « la session Zyvro » ou « l'agent qui fait les tests » :
        on accepte un nom ou un projet, à condition qu'il n'en désigne qu'une.
        """
        query = (query or "").strip()
        sessions = self.all_sessions()
        if not sessions:
            raise ServiceValidationError("No Zyvro Studio is connected, or it has no agent session open.")
        if query.startswith("sensor."):
            from homeassistant.helpers import entity_registry as er  # noqa: PLC0415

            entry = er.async_get(self.hass).async_get(query)
            if entry is not None:
                query = entry.unique_id.removeprefix("session_")
        for studio, session in sessions:
            if session.id == query:
                return studio, session
        if not query and len(sessions) == 1:
            return sessions[0]
        needle = query.casefold()
        exact = [(st, se) for st, se in sessions if needle in (se.name.casefold(), se.project_name.casefold())]
        if len(exact) == 1:
            return exact[0]
        loose = [
            (st, se)
            for st, se in sessions
            if needle and (needle in se.name.casefold() or needle in se.project_name.casefold())
        ]
        if len(loose) == 1:
            return loose[0]
        names = ", ".join(f"'{se.name}' ({se.project_name})" for _, se in sessions)
        if len(exact) > 1 or len(loose) > 1:
            raise ServiceValidationError(f"Several agent sessions match '{query}': {names}. Use a session_id.")
        raise ServiceValidationError(f"No agent session matches '{query}'. Open sessions: {names}.")

    def studio_for(self, name: str | None = None) -> Studio:
        """Le Studio à qui parler : le seul connecté, ou celui qu'on nomme."""
        connected = [st for st in self.studios.values() if st.connected]
        if not connected:
            raise ServiceValidationError("No Zyvro Studio is connected.")
        if name:
            needle = name.casefold()
            named = [st for st in connected if needle in st.name.casefold() or st.id == name]
            if len(named) == 1:
                return named[0]
        if len(connected) == 1:
            return connected[0]
        raise ServiceValidationError(
            "Several Macs run Zyvro Studio: " + ", ".join(st.name for st in connected) + ". Name one."
        )

    # ---- commandes vers Studio -----------------------------------------

    async def command(
        self, studio: Studio, command: str, args: dict[str, Any], timeout: float = COMMAND_TIMEOUT, log: bool = True
    ) -> Any:
        if not studio.connected or studio.connection is None:
            raise HomeAssistantError(f"Zyvro Studio '{studio.name}' is not connected.")
        cmd_id = uuid.uuid4().hex
        key = f"{studio.id}:{cmd_id}"
        future: asyncio.Future[Any] = self.hass.loop.create_future()
        self._pending[key] = future
        studio.connection.send_message(
            websocket_api.event_message(
                studio.subscription, {"command": command, "cmd_id": cmd_id, "args": args}
            )
        )
        label = command + (f" {args['action']}" if isinstance(args.get("action"), str) else "")
        started = time.monotonic()
        try:
            async with asyncio.timeout(timeout):
                result = await future
        except TimeoutError as err:
            if log:
                self.note("command", studio.name, ok=False, command=label, error=f"no answer in {timeout:.0f} s")
            raise HomeAssistantError(f"Zyvro Studio did not answer '{command}' in time.") from err
        except HomeAssistantError as err:
            if log:
                self.note("command", studio.name, ok=False, command=label, error=str(err))
            raise
        finally:
            self._pending.pop(key, None)
        if log:
            self.note("command", studio.name, command=label, seconds=round(time.monotonic() - started, 1))
        return result

    # ---- panneau --------------------------------------------------------

    def panel_state(self) -> dict[str, Any]:
        """Ce que montre le panneau Zyvro : les Mac, leurs sessions, l'activité."""
        studios = []
        for studio in sorted(self.studios.values(), key=lambda st: (not st.connected, st.name.casefold())):
            sessions = sorted(studio.sessions.values(), key=lambda se: (se.state != "waiting", se.state != "working", se.name.casefold()))
            studios.append(
                {
                    "id": studio.id,
                    "name": studio.name,
                    "version": studio.version,
                    "connected": studio.connected,
                    "since": studio.connected_at if studio.connected else studio.disconnected_at,
                    "projects": [p["name"] or p["path"] for p in studio.projects],
                    "sessions": [{**se.summary(), "updated_at": se.updated_at} for se in sessions],
                }
            )
        return {"studios": studios, "activity": list(self.activity), "last_image": self.last_image}

    @callback
    def reply(self, studio: Studio, cmd_id: str, ok: bool, result: Any, error: str | None) -> bool:
        future = self._pending.get(f"{studio.id}:{cmd_id}")
        if future is None or future.done():
            return False
        if ok:
            future.set_result(result)
        else:
            future.set_exception(HomeAssistantError(error or "Zyvro Studio refused the command."))
        return True
