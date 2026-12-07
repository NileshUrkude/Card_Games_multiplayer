// Team label for a place: places 0 and 2 are Team 1, places 1 and 3 are Team 2
const teamOf = (place) => (place % 2 === 0 ? "Team 1" : "Team 2");

// Short status words. They are shown in red under the name.
const STATUS_TEXT = {
  left: "LEFT",
  offline: "OFFLINE",
  slow: "SLOW CONNECTION",
};

// Returns a copy of the room with:
// - seats: name · team · status on one line (used by the other games, as before)
// - plainSeats: name · team only (Asta Chamma uses this and shows the status in red below)
// - statusText: the red status word for each place, or "" when all is well
export function displayRoom(room) {
  const status = room.status || [];

  const plainSeats = room.seats.map((name, place) => {
    if (!name) return name;
    return room.teams ? `${name} · ${teamOf(place)}` : name;
  });

  const seats = room.seats.map((name, place) => {
    if (!name) return name;
    const parts = [name];
    if (room.teams) parts.push(teamOf(place));
    if (STATUS_TEXT[status[place]]) parts.push(STATUS_TEXT[status[place]].toLowerCase());
    return parts.join(" · ");
  });

  const statusText = room.seats.map((_, place) => STATUS_TEXT[status[place]] || "");

  return { ...room, seats, plainSeats, statusText };
}