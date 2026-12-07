import { useState } from "react";
import RulesButton from "./RulesButton";

export default function RoomBar({ room, onLeave }) {
  const [copied, setCopied] = useState(false);

  // Copy the room code to the clipboard
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // the browser blocked the clipboard: nothing to do
    }
  }

  // Share with the phone's share menu, or copy if sharing is not available
  function share() {
    const text = `Join my ${room.game_name} room. Code: ${room.code}`;
    if (navigator.share) {
      navigator.share({ title: "Card Games", text }).catch(() => {});
    } else {
      copyCode();
    }
  }

  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-green-900 p-3 text-white">
      <div>
        <p className="text-xs text-white/70">{room.game_name}</p>
        {!room.solo && (
          <p className="text-xl font-extrabold tracking-widest">
            {room.code}
          </p>
        )}
      </div>

      <div className="flex flex-wrap justify-end gap-1 text-xs font-bold">
        {!room.solo && (
          <>
            <button type="button" onClick={copyCode} className="rounded bg-white/20 px-2 py-1">
              {copied ? "Copied" : "Copy code"}
            </button>
            <button type="button" onClick={share} className="rounded bg-white/20 px-2 py-1">
              Share
            </button>
          </>
        )}
        <RulesButton gameId={room.game} />
        <button type="button" onClick={onLeave} className="rounded bg-red-700 px-2 py-1">
          Leave
        </button>
      </div>
    </div>
  );
}