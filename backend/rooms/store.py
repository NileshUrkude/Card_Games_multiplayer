import random
import string
import uuid

from games import GAME_CLASSES

# All rooms live here, in memory. They reset when the server restarts.
ROOMS = {}

# The games we support. To add a game, add it here and in games/__init__.py.
GAMES = {
    "satte_pe_satta": {"name": "Satte pe Satta", "icon": "7♥", "seats": 5, "min_players": 4},
    "five_three_two": {"name": "5-3-2", "icon": "5-3-2", "seats": 3, "min_players": 3},
    "asta_chamma": {"name": "Asta Chamma", "icon": "8-4", "seats": 4, "min_players": 4},
    "court": {"name": "Court", "icon": "A♠", "seats": 4, "min_players": 4},
    "rummy": {"name": "Rummy", "icon": "AKQ 🃏", "seats": 2, "min_players": 2},
    "chourail": {"name": "Chourail", "icon": "AAA", "seats": 4, "min_players": 2},
}


def is_team_room(room):
    """Team rooms: Court always, and Asta Chamma in team mode.
    Team 1 = places 0 and 2, Team 2 = places 1 and 3."""
    if room["game"] == "court":
        return True
    return room["game"] == "asta_chamma" and room.get("mode") == "team"


def room_size(game, mode):
    """How many places a room has. Chourail uses its mode ("2" or "4") as the player count."""
    if game == "chourail" and mode in ("2", "4"):
        return int(mode)
    return GAMES[game]["seats"]


def minimum_players(room):
    """How many players are needed before the game starts. Bots fill the rest."""
    if room["game"] == "chourail":
        return room_size(room["game"], room.get("mode"))
    return GAMES[room["game"]]["min_players"]


def make_code():
    """A random 5-letter room code, like QXKTA."""
    while True:
        code = "".join(random.choices(string.ascii_uppercase, k=5))
        if code not in ROOMS:
            return code


def _new_seat(name, player_id, device):
    """One human's place.
    online = connected right now. ms = last measured delay.
    left = left during a game (a bot plays this place until they come back)."""
    return {"player_id": player_id, "name": name, "device": device,
            "online": True, "ms": None, "left": False}


def _name_taken(room, name):
    """Is this name already used by a human in the room?"""
    wanted = name.strip().lower()
    return any(
        s and not s.get("bot") and not s.get("left") and s["name"].strip().lower() == wanted
        for s in room["seats"]
    )


def create_room(game, name, solo=False, mode="single", seat=0, device=""):
    """Make a room. solo=True means 'play with bots' and starts at once.
    seat = the place the creator picks (team rooms only)."""
    code = make_code()
    player_id = str(uuid.uuid4())
    me = _new_seat(name, player_id, device)
    room = {"code": code, "game": game, "solo": solo, "mode": mode, "reserved": {}}

    size = room_size(game, mode)
    room["seats"] = [None] * size
    if solo:
        # Play with bots: I take the first place, bots take the rest
        bots = [{"player_id": None, "name": f"Bot {i}", "bot": True}
                for i in range(1, minimum_players(room))]
        room["seats"] = [me] + bots
    else:
        place = seat if is_team_room(room) and 0 <= seat < size else 0
        room["seats"][place] = me

    ROOMS[code] = room
    if solo:
        start_game(room)
    return code, player_id


def _restore_index(room, device):
    """The place this device had before, or None."""
    for i, s in enumerate(room["seats"]):
        if s and s.get("device") == device and (s.get("left") or s.get("player_id")):
            return i
    if device in room["reserved"]:
        return room["reserved"][device]["seat"]
    return None


def rejoin_room(room, device):
    """Give this device its old place back. Returns (player_id, error)."""
    idx = _restore_index(room, device)
    if idx is None:
        return None, "No place to rejoin in this room"

    seat = room["seats"][idx]
    if seat is None:
        # It left before the game started, and the place is still free
        name = room["reserved"].pop(device, {"name": "Player"})["name"]
        player_id = str(uuid.uuid4())
        room["seats"][idx] = _new_seat(name, player_id, device)
        return player_id, None

    if seat.get("left"):
        # It left during a game: take the place back from the bot
        player_id = str(uuid.uuid4())
        seat.update({"player_id": player_id, "left": False, "bot": False,
                     "online": True, "device": device})
        return player_id, None

    if seat.get("device") == device and seat.get("player_id"):
        # The same browser is still in the room (for example, in a new tab)
        return seat["player_id"], None

    return None, "Your place has been taken by someone else"


def join_room(code, name, seat=None, device=""):
    """Join a room. Returns (player_id, error).
    A device that was in the room before gets its old place back.
    In team rooms, 'seat' is the place picked. Otherwise the first free place is used."""
    room = ROOMS.get(code)
    if room is None:
        return None, "Room not found"

    if device and _restore_index(room, device) is not None:
        return rejoin_room(room, device)

    if room.get("engine"):
        return None, "This game has already started"
    if _name_taken(room, name):
        return None, ("This name is already used in this room. Change your name "
                      "(top-right corner) and try again.")

    player_id = str(uuid.uuid4())
    me = _new_seat(name, player_id, device)

    if is_team_room(room) and seat is not None:
        if not 0 <= seat < len(room["seats"]):
            return None, "Place not found"
        if room["seats"][seat] is not None:
            return None, "That place is already taken"
        room["seats"][seat] = me
        return player_id, None

    for i, s in enumerate(room["seats"]):
        if s is None:
            room["seats"][i] = me
            return player_id, None
    return None, "Room is full"


def leave_room(room, player_id):
    """A player leaves. Before the game starts, the place is freed but kept for their device.
    During a game, a bot plays their place until they come back."""
    idx = seat_of(room, player_id)
    if idx is None:
        return False
    s = room["seats"][idx]
    if room.get("engine"):
        s.update({"left": True, "bot": True, "player_id": None, "online": False})
    else:
        if s.get("device"):
            room["reserved"][s["device"]] = {"seat": idx, "name": s["name"]}
        room["seats"][idx] = None
    return True


def set_online(room, idx, value):
    if idx is not None and idx < len(room["seats"]) and room["seats"][idx]:
        room["seats"][idx]["online"] = value


def set_latency(room, idx, ms):
    try:
        ms = int(ms)
    except (TypeError, ValueError):
        return
    if idx is not None and idx < len(room["seats"]) and room["seats"][idx]:
        room["seats"][idx]["ms"] = max(0, min(ms, 60000))


def seat_status(room):
    """One word per place: empty, left, bot, offline, slow, or online."""
    status = []
    for s in room["seats"]:
        if not s:
            status.append("empty")
        elif s.get("left"):
            status.append("left")
        elif s.get("bot"):
            status.append("bot")
        elif not s.get("online", True):
            status.append("offline")
        elif (s.get("ms") or 0) > 1000:
            status.append("slow")
        else:
            status.append("online")
    return status


def seat_of(room, player_id):
    """Which place is this player in? None if they are not in the room."""
    for i, seat in enumerate(room["seats"]):
        if seat and seat.get("player_id") == player_id:
            return i
    return None


def room_state(room):
    """What we send to the browser (names only, no secret ids)."""
    info = GAMES[room["game"]]
    return {
        "code": room["code"],
        "game": room["game"],
        "game_name": info["name"],
        "min_players": info["min_players"],
        "seats": [s["name"] if s else None for s in room["seats"]],
        "status": seat_status(room),
        "solo": room.get("solo", False),
        "mode": room.get("mode", "single"),
        "teams": is_team_room(room),
    }


def start_game(room):
    """Fill the empty places with bots, then start the game."""
    if room.get("engine"):
        return

    if is_team_room(room):
        seats = []
        for i, s in enumerate(room["seats"]):
            seats.append(s if s else {"player_id": None, "name": f"Bot {i + 1}", "bot": True})
    else:
        seats = [s for s in room["seats"] if s]
        need = minimum_players(room)
        while len(seats) < need:
            bot_no = sum(1 for s in seats if s.get("bot")) + 1
            seats.append({"player_id": None, "name": f"Bot {bot_no}", "bot": True})
    room["seats"] = seats

    engine = GAME_CLASSES[room["game"]](seats)
    engine.mode = room.get("mode", "single")
    engine.start()
    room["engine"] = engine


def restart_game(room):
    """Start a fresh game in the same room, with the same players and bots.
    Only works after the last game has finished."""
    engine = room.get("engine")
    if not engine or not getattr(engine, "match_over", False):
        return False
    room["engine"] = None
    start_game(room)
    return True


def state_for(room, seat):
    """Everything one player's browser needs, including only their own private parts."""
    state = room_state(room)
    state["my_seat"] = seat
    state["is_host"] = seat == 0
    engine = room.get("engine")
    state["started"] = engine is not None
    if engine:
        state["game_state"] = engine.state_for(seat)
    return state