import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { roomSocketUrl } from "../api";
import Loader from "../components/Loader";
import RoomBar from "../components/RoomBar";
import WaitingSeats from "../components/WaitingSeats";
import { displayRoom } from "../components/roomLabels";

const SatteTable = lazy(() => import("../games/satte_pe_satta/SatteTable"));
const FiveThreeTwoTable = lazy(() => import("../games/five_three_two/FiveThreeTwoTable"));
const AstaTable = lazy(() => import("../games/asta_chamma/AstaTable"));
const CourtTable = lazy(() => import("../games/court/CourtTable"));
const RummyTable = lazy(() => import("../games/rummy/RummyTable"));
const ChourailTable = lazy(() => import("../games/chourail/ChourailTable"));

// Which table screen belongs to which game
const TABLES = {
  satte_pe_satta: SatteTable,
  five_three_two: FiveThreeTwoTable,
  asta_chamma: AstaTable,
  court: CourtTable,
  rummy: RummyTable,
  chourail: ChourailTable,
};

export default function Lobby() {
  const { code } = useParams();
  const [room, setRoom] = useState(null);
  const [lost, setLost] = useState(false);
  const socket = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const playerId = localStorage.getItem("player_" + code);
    if (!playerId) {
      navigate("/");
      return;
    }

    const ws = new WebSocket(roomSocketUrl(code, playerId));
    socket.current = ws;
    let pingTimer = null;

    ws.onopen = () => {
      // Every 5 seconds, ask the server to answer, so we can measure the delay
      const ping = () => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ action: "ping", t: Date.now() }));
        }
      };
      ping();
      pingTimer = setInterval(ping, 5000);
    };

    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.type === "pong") {
        // Report the measured delay to the server, which shows it next to our name
        const ms = Date.now() - msg.t;
        ws.send(JSON.stringify({ action: "latency", ms }));
        return;
      }
      setRoom(msg);
    };

    ws.onclose = () => {
      if (socket.current === ws) setLost(true);
    };

    return () => {
      clearInterval(pingTimer);
      ws.close();
    };
  }, [code, navigate]);

  // Send a message to the server, like { action: "start" }
  const send = (msg) => {
    if (socket.current && socket.current.readyState === WebSocket.OPEN) {
      socket.current.send(JSON.stringify(msg));
    }
  };

  // Leave the room: the server frees the place (or a bot takes it during a game)
  function leave() {
    if (!window.confirm("Leave this room? You can come back from Home → My rooms.")) return;
    send({ action: "leave" });
    socket.current = null;
    navigate("/");
  }

  if (lost) {
    return (
      <div className="p-6 text-center">
        <p className="mb-2 font-semibold text-red-600">Disconnected</p>
        <p className="mb-4 text-sm">Refresh the page once to continue.</p>
        <button
          onClick={() => window.location.reload()}
          className="rounded bg-green-700 px-4 py-2 text-white"
        >
          Refresh
        </button>
      </div>
    );
  }

  if (!room) return <Loader text="Connecting to the room..." />;

  const Table = room.started ? TABLES[room.game] : null;

  return (
    <div className="mx-auto w-full max-w-2xl p-4">
      <RoomBar room={room} onLeave={leave} />

      {/* Waiting room: before the game starts */}
      {!room.started && (
        <>
          <WaitingSeats room={room} />
          {room.is_host ? (
            <button
              onClick={() => send({ action: "start" })}
              className="mt-3 w-full rounded bg-green-700 p-3 text-white"
            >
              Start game (empty places become bots)
            </button>
          ) : (
            <p className="mt-3 text-center text-gray-600">Waiting for the host to start...</p>
          )}
        </>
      )}

      {/* The game table. The wrapper gives every game the same maximum width on desktop. */}
      {Table && (
        <div className="[&>div]:!max-w-2xl">
          <Suspense fallback={<Loader text="Loading game..." />}>
            <Table room={displayRoom(room)} send={send} />
          </Suspense>
        </div>
      )}
    </div>
  );
}