"""Constantes partagées par l'intégration Zyvro Studio."""

from __future__ import annotations

from typing import Final

DOMAIN: Final = "zyvro"

# Version du protocole entre Studio et cette intégration. Studio l'envoie dans
# `zyvro/connect` ; une version qu'on ne connaît pas est refusée avec un message
# clair plutôt que de mal comprendre ce qu'il envoie.
PROTOCOL: Final = 1

# Le signal du dispatcher qui prévient les plateformes (capteurs) qu'un Studio
# s'est connecté, déconnecté ou a envoyé un nouvel état.
SIGNAL_UPDATE: Final = f"{DOMAIN}_update"

# Le panneau de la barre latérale : l'activité récente a changé.
SIGNAL_PANEL: Final = f"{DOMAIN}_panel"

# Le panneau Zyvro : son adresse dans Home Assistant et celle de son script.
PANEL_URL: Final = "zyvro"
STATIC_URL: Final = "/zyvro_static"

# Les états d'une session d'agent, tels que Studio les calcule.
#   working  l'agent travaille (un tour est en cours)
#   waiting  le tour est en cours mais l'agent attend quelqu'un sur le Mac
#            (une permission, une question) : l'écran ne bouge plus
#   idle     le tour est fini, l'agent attend la prochaine consigne
#   unknown  Studio ne sait pas lire le journal de ce harnais
STATES: Final = ["working", "waiting", "idle", "unknown"]

# Combien de temps on attend la réponse de Studio à une commande.
COMMAND_TIMEOUT: Final = 20.0

# Les événements tirés sur le bus de Home Assistant, pour les automatisations.
EVENT_TURN_FINISHED: Final = f"{DOMAIN}_turn_finished"
EVENT_WAITING: Final = f"{DOMAIN}_waiting"
EVENT_SESSION_OPENED: Final = f"{DOMAIN}_session_opened"
EVENT_SESSION_CLOSED: Final = f"{DOMAIN}_session_closed"
EVENT_STUDIO_CONNECTED: Final = f"{DOMAIN}_studio_connected"
EVENT_STUDIO_DISCONNECTED: Final = f"{DOMAIN}_studio_disconnected"
