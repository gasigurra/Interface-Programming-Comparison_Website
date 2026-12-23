import io from 'socket.io-client';

// In dev (`npm run dev`), connect to the local Socket.IO server.
// In production (`npm run build`), connect to the same origin serving the app.
const serverUrl =
  import.meta.env.VITE_SERVER_URL ||
  (import.meta.env.DEV ? 'http://localhost:3000' : undefined);

export const socket = io(serverUrl);

const PLAYER_TOKEN_KEY = 'arena_player_token';

export function getPlayerToken() {
  let token = sessionStorage.getItem(PLAYER_TOKEN_KEY);
  if (!token) {
    token = globalThis.crypto?.randomUUID
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    sessionStorage.setItem(PLAYER_TOKEN_KEY, token);
  }
  return token;
}
