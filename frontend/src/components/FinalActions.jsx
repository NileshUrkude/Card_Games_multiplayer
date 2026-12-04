import { Link } from "react-router-dom";

// The two buttons shown when a whole game has finished
export default function FinalActions({ onRematch }) {
  return (
    <div className="mt-3 flex flex-col gap-2">
      <button
        type="button"
        onClick={onRematch}
        className="w-full rounded-md border-2 border-yellow-400 bg-green-700 py-2 font-extrabold text-white shadow"
      >
        Play one more round
      </button>
      <Link
        to="/"
        className="w-full rounded-md border-2 border-yellow-500 bg-gray-700 py-2 text-center font-extrabold text-white shadow"
      >
        Back to games
      </Link>
    </div>
  );
}