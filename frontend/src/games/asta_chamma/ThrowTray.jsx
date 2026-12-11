import { useEffect, useState } from "react";

// How long the cowries shake before they land (milliseconds)
const ROLL_TIME = 1200;
// How often the cowries flip face up or face down while shaking
const FLIP_EVERY = 300;

// Shuffle a list into a random order
const shuffle = (list) => [...list].sort(() => Math.random() - 0.5);

// Animations used by the tray
const KEYFRAMES = `
@keyframes cowrieShake {
  0%   { transform: translate(0px, 0px) rotate(0deg); }
  25%  { transform: translate(-3px, 2px) rotate(-5deg); }
  50%  { transform: translate(3px, -2px) rotate(5deg); }
  75%  { transform: translate(-2px, -2px) rotate(-3deg); }
  100% { transform: translate(0px, 0px) rotate(0deg); }
}
@keyframes cowrieFlip {
  0%   { transform: scaleY(0.15); opacity: 0.5; }
  100% { transform: scaleY(1); opacity: 1; }
}
@keyframes housesPop {
  0%   { transform: scale(0.6); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}`;

// One cowrie, shown from the photo /cowrie.jpg.
// The photo has two shells: the top half is the closed back, the bottom half shows the open slit.
// open = true shows the bottom half (open side up). open = false shows the top half (closed side up).
// While shaking, "tick" changes every flip, so the picture turns over again each time.
function Shell({ open, flipping, tick, index }) {
  return (
    <div
      className="w-25 shrink-0 sm:w-20"
      style={{
        animation: flipping ? `cowrieShake 0.35s ease-in-out ${index * 0.05}s infinite` : "none",
      }}
    >
      <div
        key={tick}
        className="w-full overflow-hidden rounded-md"
        style={{
          aspectRatio: "8 / 3",                  // one shell's share of the photo
          backgroundImage: "url(/cowrie.jpg)",
          backgroundRepeat: "no-repeat",
          backgroundSize: "100% 200%",           // the photo is twice as tall as one shell
          backgroundPosition: open ? "center bottom" : "center top",
          animation: flipping ? `cowrieFlip ${FLIP_EVERY / 1000}s ease-out both` : "none",
        }}
        aria-label={open ? "Cowrie, open side up" : "Cowrie, closed side up"}
      />
    </div>
  );
}

// The throw box.
// canThrow   = true when it is my turn to throw (shows the button)
// onThrow    = what to do when the button is pressed
// openSides  = how many cowries land open (0 to 4), from the server
// throwValue = houses moved by the last throw
// extra      = true if the last throw gives an extra turn
// throwId    = counts throws; a new value starts the shake
// label      = the short line at the top of the box
export default function ThrowTray({ canThrow, onThrow, openSides, throwValue, extra, throwId, label }) {
  const [seenId, setSeenId] = useState(0);                          // last throw this box has reacted to
  const [rolling, setRolling] = useState(false);                    // true while the cowries shake
  const [faces, setFaces] = useState([false, false, false, false]); // open (true) or closed (false)
  const [slots, setSlots] = useState([0, 1, 2, 3]);                 // which place each cowrie sits in
  const [tick, setTick] = useState(0);                              // changes on every flip

  // A new throw id means a new throw. We notice it while drawing, not inside an effect.
  if (throwId !== seenId) {
    setSeenId(throwId);
    setRolling(throwId > 0);                                        // no shake on the very first draw
  }

  // While shaking: keep flipping and swapping the cowries, then land them on the real result
  useEffect(() => {
    if (!rolling) return;

    const flip = setInterval(() => {
      setSlots(shuffle([0, 1, 2, 3]));
      setFaces([0, 1, 2, 3].map(() => Math.random() < 0.5));
      setTick((t) => t + 1);
    }, FLIP_EVERY);

    const land = setTimeout(() => {
      // Land exactly as many open cowries as the server says
      const open = [false, false, false, false];
      const pick = shuffle([0, 1, 2, 3]);
      for (let i = 0; i < openSides; i++) open[pick[i]] = true;
      setFaces(open);
      setSlots([0, 1, 2, 3]);
      setRolling(false);
    }, ROLL_TIME);

    return () => {
      clearInterval(flip);
      clearTimeout(land);
    };
  }, [rolling, openSides]);

  return (
    <div className="mt-3 rounded-2xl border-4 border-amber-800 bg-black p-3 text-center text-white shadow-inner">
      <p className="mb-2 text-sm font-bold">{label}</p>

      {/* The black box that holds all four cowries.
          overflow-hidden keeps the shaking cowries inside it. */}
      <div className="relative flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-black p-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ order: slots[i] }}>
            <Shell open={faces[i]} flipping={rolling} tick={tick} index={i} />
          </div>
        ))}
      </div>

      {/* Result: shaking, then the houses in large text */}
      <div className="mt-3 min-h-[4.5rem]">
        {rolling ? (
          <p className="text-lg font-extrabold text-amber-200">Shaking the cowries...</p>
        ) : throwValue ? (
          <div key={throwId} style={{ animation: "housesPop 0.3s ease-out" }}>
            {/* <p className="text-3xl font-extrabold text-yellow-300 drop-shadow">{throwValue} HOUSES</p> */}
            <p className="text-xs font-semibold text-amber-100">{throwValue} HOUSES</p>
            {extra && <p className="mt-1 text-sm font-semibold text-green-100">EXTRA TURN!</p>}
          </div>
        ) : (
          <p className="text-sm text-amber-100">No throw yet</p>
        )}
      </div>

      {canThrow && (
        <button
          onClick={onThrow}
          className="mt-2 w-full rounded-lg bg-orange-500 p-3 font-bold text-white shadow active:scale-95"
        >
          Throw cowries
        </button>
      )}

      {/* The animations are defined here, so this file works on its own */}
      <style>{KEYFRAMES}</style>
    </div>
  );
}