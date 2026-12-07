// Backend address. On Render we set VITE_API_URL; locally we use localhost.
const API = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

// ---------- helpers for a slow server ----------

// A fetch that gives up after `ms` milliseconds
function fetchWithTimeout(url, options = {}, ms = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
}

// Keep trying until the server answers. It may be waking up (about two minutes at most).
async function fetchUntilAwake(url) {
  let lastError = new Error("Server did not answer");
  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      const res = await fetchWithTimeout(url, {}, 8000);
      if (res.ok) return res;
      lastError = new Error(`Server answered ${res.status}`);
    } catch (e) {
      lastError = e;
    }
    await new Promise((resolve) => setTimeout(resolve, 4000));
  }
  throw lastError;
}

// ---------- this device ----------

// A random id kept in this browser. It lets a player come back to the same place later.
export function getDeviceId() {
  let id = localStorage.getItem("device_id");
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem("device_id", id);
  }
  return id;
}

// ---------- game list (remembered on this device) ----------

const GAMES_KEY = "games_list";

export function cachedGames() {
  try {
    return JSON.parse(localStorage.getItem(GAMES_KEY)) || [];
  } catch {
    return [];
  }
}

export async function getGames() {
  const res = await fetchUntilAwake(API + "/games/");
  const list = await res.json();
  localStorage.setItem(GAMES_KEY, JSON.stringify(list));
  return list;
}

// ---------- my rooms (used by the Rejoin list on the home page) ----------

const ROOMS_KEY = "my_rooms";

export function cachedRooms() {
  try {
    return JSON.parse(localStorage.getItem(ROOMS_KEY)) || [];
  } catch {
    return [];
  }
}

function rememberRoom(code, game) {
  const list = cachedRooms().filter((r) => r.code !== code);
  list.unshift({ code, game });
  localStorage.setItem(ROOMS_KEY, JSON.stringify(list.slice(0, 10)));
}

export function forgetRoom(code) {
  localStorage.setItem(ROOMS_KEY, JSON.stringify(cachedRooms().filter((r) => r.code !== code)));
}

// ---------- rooms ----------

async function post(path, body, ms = 15000) {
  const res = await fetchWithTimeout(
    API + path,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    ms
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

export const getRoom = (code) =>
  fetchWithTimeout(API + `/rooms/${code}/`, {}, 15000).then((r) => r.json());

// mode = "single" or "team", or "2" / "4" players for Chourail. seat = place in a team room.
export async function createRoom(game, name, solo = false, mode = "single", seat = 0) {
  const data = await post("/rooms/create/", { game, name, solo, mode, seat, device: getDeviceId() });
  if (!solo) rememberRoom(data.code, game);
  return data;
}

// seat = the place picked in a team room (null = first free place)
export async function joinRoom(code, name, seat = null) {
  const data = await post("/rooms/join/", { code, name, seat, device: getDeviceId() });
  rememberRoom(data.code, data.game);
  return data;
}

// Come back to this device's old place in a room
export async function rejoinRoom(code) {
  const data = await post("/rooms/rejoin/", { code, device: getDeviceId() });
  rememberRoom(data.code, data.game);
  return data;
}

// Remember who I am in this room (used by the room screen)
export function savePlayer(data) {
  localStorage.setItem("player_" + data.code, data.player_id);
}

// WebSocket address. http becomes ws, https becomes wss.
export function roomSocketUrl(code, playerId) {
  const base = API.replace(/\/api$/, "").replace(/^http/, "ws");
  return `${base}/ws/room/${code}/?player=${playerId}`;
}