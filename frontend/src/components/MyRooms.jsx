import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { cachedGames, cachedRooms, forgetRoom, getRoom, rejoinRoom, savePlayer } from "../api";

// Shows a Rejoin button only for the LAST room this device played in,
// and only while that room's game has started and is not over.
export default function MyRooms() {
  // Read the saved room when the component is created (no state change inside an effect)
  const [room] = useState(() => cachedRooms()[0] || null);
  const [live, setLive] = useState(false);     // true while the game is still running
  const [hidden, setHidden] = useState(false); // true if the room no longer exists
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  // Ask the server whether that room's game is still running
  useEffect(() => {
    if (!room) return;
    let active = true;
    getRoom(room.code)
      .then((state) => {
        if (!active) return;
        if (state.error) {
          forgetRoom(room.code);
          setHidden(true);
          return;
        }
        setLive(!!state.started && !state.over);
      })
      .catch(() => {
        if (active) setLive(false);
      });
    return () => {
      active = false;
    };
  }, [room]);

  if (!room || hidden || !live) return null;

  const gameName = (cachedGames().find((g) => g.id === room.game) || {}).name || room.game;

  async function rejoin() {
    setBusy(true);
    setError("");
    try {
      const data = await rejoinRoom(room.code);
      savePlayer(data);
      navigate("/room/" + room.code);
    } catch (e) {
      setError(e.message);
      setLive(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-6 rounded-xl border p-3">
      <p className="mb-2 text-sm font-bold">Game in progress</p>
      {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm">
          {gameName} · <b className="tracking-widest">{room.code}</b>
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={rejoin}
          className="rounded bg-green-700 px-3 py-1 text-xs font-bold text-white disabled:opacity-50"
        >
          {busy ? "Joining..." : "Rejoin"}
        </button>
      </div>
    </div>
  );
}