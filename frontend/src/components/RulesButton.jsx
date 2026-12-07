import { useState } from "react";
import { RULES } from "./gameRules";

// The Rules button and its popup. It only exports the component.
export default function RulesButton({ gameId }) {
  const [open, setOpen] = useState(false);
  const rules = RULES[gameId];
  if (!rules) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded bg-white/20 px-2 py-1 text-xs font-bold text-white"
      >
        Rules
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-4 text-left text-sm text-black"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-bold">{rules.title} rules</h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded bg-gray-200 px-2">
                ✕
              </button>
            </div>
            <ul className="list-disc space-y-1 pl-5">
              {rules.items.map((text, i) => (
                <li key={i}>{text}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}