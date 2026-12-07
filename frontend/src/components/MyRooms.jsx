import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { cachedGames, cachedRooms, forgetRoom, rejoinRoom, savePlayer } from "../api";

// The rooms this device has played in, with a Rejoin button for each one
export default function MyRooms() {
  const [rooms, setRooms] = useState(cachedRooms);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const navigate = useNavigate();

  if (rooms.length === 0) return null;

  // The game's name from the saved game list
  const gameName = (id) => (cachedGames().find((g) => g.id === id) || {}).name || id;

  async function rejoin(code) {
    setBusy(code);
    setError("");
    try {
      const data = await rejoinRoom(code);
      savePlayer(data);
      navigate("/room/" + code);
    } catch (e) {
      setError(e.message);
      if (/not found/i.test(e.message)) {
        forgetRoom(code);
        setRooms(cachedRooms());
      }
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="mb-6 rounded-xl border p-3">
      <p className="mb-2 text-sm font-bold">My rooms</p>
      {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
      {rooms.map((r) => (
        <div key={r.code} className="mb-2 flex items-center justify-between gap-2">
          <span className="text-sm">
            {gameName(r.game)} · <b className="tracking-widest">{r.code}</b>
          </span>
          <button
            type="button"
            disabled={busy === r.code}
            onClick={() => rejoin(r.code)}
            className="rounded bg-green-700 px-3 py-1 text-xs font-bold text-white disabled:opacity-50"
          >
            {busy === r.code ? "Joining..." : "Rejoin"}
          </button>
        </div>
      ))}
    </div>
  );
}