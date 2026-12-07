from rest_framework.decorators import api_view
from rest_framework.response import Response

from . import store


def as_int(value, default):
    """Turn a value from the browser into a whole number. Use the default if it is not one."""
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def clean_device(value):
    """The device id from the browser, cut to a safe length."""
    return str(value or "").strip()[:64]


@api_view(["GET"])
def games(request):
    """List of games for the home screen."""
    return Response([
        {
            "id": key,
            "name": g["name"],
            "icon": g["icon"],
            "seats": g["seats"],
            "soon": g.get("soon", False),
        }
        for key, g in store.GAMES.items()
    ])


@api_view(["POST"])
def create(request):
    game = request.data.get("game")
    name = request.data.get("name", "").strip()
    solo = bool(request.data.get("solo", False))
    mode = request.data.get("mode", "single")
    seat = as_int(request.data.get("seat"), 0)
    device = clean_device(request.data.get("device"))

    if game == "chourail":
        mode = str(mode) if str(mode) in ("2", "4") else "4"
    elif mode not in ("single", "team"):
        mode = "single"

    if game not in store.GAMES or not name:
        return Response({"error": "Enter your name first"}, status=400)
    code, player_id = store.create_room(game, name, solo, mode, seat, device)
    return Response({"code": code, "player_id": player_id, "game": game})


@api_view(["POST"])
def join(request):
    code = request.data.get("code", "").strip().upper()
    name = request.data.get("name", "").strip()
    seat = as_int(request.data.get("seat"), None)
    device = clean_device(request.data.get("device"))
    if not name:
        return Response({"error": "Enter your name first"}, status=400)

    player_id, error = store.join_room(code, name, seat, device)
    if error:
        return Response({"error": error}, status=400)
    return Response({"code": code, "player_id": player_id, "game": store.ROOMS[code]["game"]})


@api_view(["POST"])
def rejoin(request):
    code = request.data.get("code", "").strip().upper()
    device = clean_device(request.data.get("device"))
    room = store.ROOMS.get(code)
    if room is None:
        return Response({"error": "Room not found"}, status=404)
    if not device:
        return Response({"error": "This device has no saved place"}, status=400)

    player_id, error = store.rejoin_room(room, device)
    if error:
        return Response({"error": error}, status=400)
    return Response({"code": code, "player_id": player_id, "game": room["game"]})


@api_view(["GET"])
def room(request, code):
    found = store.ROOMS.get(code.upper())
    if found is None:
        return Response({"error": "Room not found"}, status=404)
    return Response(store.room_state(found))