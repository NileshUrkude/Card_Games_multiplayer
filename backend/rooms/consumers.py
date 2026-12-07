import asyncio
from urllib.parse import parse_qs

from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.layers import get_channel_layer

from core.bot import choose_move

from . import store


async def broadcast(room):
    """Send every player in the room their own fresh view of the game."""
    await get_channel_layer().group_send(f"room_{room['code']}", {"type": "room_update"})


def is_bot_turn(engine):
    return engine.turn is not None and engine.seats[engine.turn].get("bot")


async def drive(room, delay=0):
    """The room's clock. It waits after each step, plays for the bots,
    and runs the 1-minute discard timer in Rummy. Only one clock runs per room."""
    engine = room.get("engine")
    if delay:
        await asyncio.sleep(delay)

    while engine:
        if getattr(engine, "hold", False):
            await asyncio.sleep(getattr(engine, "hold_for", 1))
            engine.advance()
            await broadcast(room)

        elif not engine.round_over and is_bot_turn(engine):
            phase = getattr(engine, "phase", "play")
            if phase != "play":
                await asyncio.sleep(1)

            seat = engine.turn
            if hasattr(engine, "apply_pass") and not engine.legal_moves(seat):
                engine.apply_pass(seat)
            else:
                engine.apply_move(seat, choose_move(engine, seat))
            await broadcast(room)

            if phase == "trump":
                await asyncio.sleep(1)

        elif getattr(engine, "deadline", None) is not None and not engine.round_over:
            await asyncio.sleep(1)
            engine.tick()
            await broadcast(room)

        else:
            break


def kick(room, delay=0):
    """Start the room's clock, unless it is already running."""
    task = room.get("task")
    if room.get("engine") and (task is None or task.done()):
        room["task"] = asyncio.create_task(drive(room, delay))


class RoomConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        self.code = self.scope["url_route"]["kwargs"]["code"].upper()
        query = parse_qs(self.scope["query_string"].decode())
        self.player_id = query.get("player", [""])[0]

        # Only players who joined this room may connect
        self.room = store.ROOMS.get(self.code)
        self.seat = store.seat_of(self.room, self.player_id) if self.room else None
        if self.seat is None:
            await self.close()
            return

        self.group = f"room_{self.code}"
        await self.channel_layer.group_add(self.group, self.channel_name)
        await self.accept()
        store.set_online(self.room, self.seat, True)   # this player is connected now
        await broadcast(self.room)
        kick(self.room, delay=1)

    async def disconnect(self, code):
        if hasattr(self, "group"):
            await self.channel_layer.group_discard(self.group, self.channel_name)
            store.set_online(self.room, self.seat, False)   # shows "offline" next to the name
            await broadcast(self.room)

    async def receive_json(self, content):
        action = content.get("action")
        room = self.room
        engine = room.get("engine")
        delay = 0

        # Connection check: the browser sends "ping" and we answer "pong" to measure the delay
        if action == "ping":
            await self.send_json({"type": "pong", "t": content.get("t")})
            return
        if action == "latency":
            store.set_latency(room, self.seat, content.get("ms"))
            await broadcast(room)
            return
        if action == "leave":
            store.leave_room(room, self.player_id)
            kick(room)                  # a bot may now have to play this place
            await broadcast(room)
            await self.close()
            return

        if action == "start" and self.seat == 0:
            store.start_game(room)
            delay = 1
        elif action == "play" and engine:
            if not engine.apply_move(self.seat, content.get("card")):
                return
        elif action == "pass" and engine and hasattr(engine, "apply_pass"):
            if not engine.apply_pass(self.seat):
                return
        elif action == "rematch" and engine and getattr(engine, "match_over", False):
            store.restart_game(room)
            delay = 1
        elif action == "next_round" and engine and self.seat == 0:
            engine.next_round()
            delay = 1
        else:
            return

        await broadcast(room)
        kick(room, delay)

    async def room_update(self, event):
        """Runs once per connected player, so each gets their own private view."""
        await self.send_json(store.state_for(self.room, self.seat))