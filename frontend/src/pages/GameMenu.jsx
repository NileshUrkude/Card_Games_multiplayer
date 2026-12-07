import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { getGames, cachedGames, createRoom, savePlayer } from "../api";
import RulesButton from "../components/RulesButton";

export default function GameMenu() {
  const { gameId } = useParams();
  // Use the remembered list at once, so the menu opens without waiting for the server
  const [game, setGame] = useState(() => cachedGames().find((g) => g.id === gameId) || null);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { name } = useOutletContext();      // name from the profile corner
  const isAsta = gameId === "asta_chamma";  // single or team
  const isChourail = gameId === "chourail"; // 2 or 4 players

  // Find this game's name and icon from the list
  useEffect(() => {
    getGames()
      .then((list) => setGame(list.find((g) => g.id === gameId)))
      .catch(() => setError("Could not reach the game server. Refresh the page to try again."));
  }, [gameId]);

  // Play with bots: make a room where every other place is a bot, and start at once
  async function playWithBots(mode) {
    try {
      const data = await createRoom(gameId, name || "Player", true, mode);
      savePlayer(data);
      navigate("/room/" + data.code);
    } catch (e) {
      setError(e.message);
    }
  }

  if (!game && !error) {
    return (
      <p className="p-6 text-center">
        Connecting to the game server... the first visit after a break can take up to a minute.
      </p>
    );
  }
  if (!game) return <p className="p-6 text-center text-red-600">{error}</p>;
  
  return (
    <div className="mx-auto max-w-md p-6 text-center">
      <div className="text-5xl">{game.icon}</div>
      <h1 className="mb-6 text-2xl font-bold">{game.name}</h1>
      <div className="mb-4 flex justify-center">
        <RulesButton gameId={gameId} />
      </div>
      {error && <p className="mb-3 text-red-600">{error}</p>}

      {isAsta ? (
        <>
          <button onClick={() => playWithBots("single")} className="mb-3 w-full rounded bg-green-700 p-3 text-white">
            Single (you + 3 bots, everyone for themselves)
          </button>
          <button onClick={() => playWithBots("team")} className="mb-3 w-full rounded bg-green-700 p-3 text-white">
            Team 2 vs 2 (a bot is your partner)
          </button>
        </>
      ) : isChourail ? (
        <>
          <button onClick={() => playWithBots("2")} className="mb-3 w-full rounded bg-green-700 p-3 text-white">
            2 players (you + 1 bot)
          </button>
          <button onClick={() => playWithBots("4")} className="mb-3 w-full rounded bg-green-700 p-3 text-white">
            4 players (you + 3 bots)
          </button>
        </>
      ) : (
        <button onClick={() => playWithBots("single")} className="mb-3 w-full rounded bg-green-700 p-3 text-white">
          Play (with bots)
        </button>
      )}

      <Link to={`/game/${gameId}/friends`} className="block w-full rounded bg-blue-700 p-3 text-white">
        Play with friends
      </Link>
      <Link to="/" className="mt-6 block text-sm text-gray-600">← All games</Link>
    </div>
  );
}