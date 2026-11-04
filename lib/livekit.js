// Server-only LiveKit room-service helper. RoomServiceClient wants an
// http(s) host, not the ws(s) URL clients connect with — LIVEKIT_URL is
// documented as the same wss:// value, so convert it here rather than
// asking for a second env var.
import { RoomServiceClient, AccessToken } from 'livekit-server-sdk';

let client;

function toHttpUrl(url) {
  return url.replace(/^wss:\/\//, 'https://').replace(/^ws:\/\//, 'http://');
}

function getRoomServiceClient() {
  if (!client) {
    const host = process.env.LIVEKIT_URL || process.env.NEXT_PUBLIC_LIVEKIT_URL;
    client = new RoomServiceClient(toHttpUrl(host), process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET);
  }
  return client;
}

// Best-effort — a match ending shouldn't fail just because the room was
// already gone (LiveKit's own empty-room timeout may have already cleaned it
// up) or the LiveKit API had a transient error.
export async function deleteLiveKitRoom(roomName) {
  try {
    await getRoomServiceClient().deleteRoom(roomName);
  } catch (err) {
    console.error('[deleteLiveKitRoom]', roomName, err.message);
  }
}

// Shared by the authenticated token route and the unauthenticated guest-join
// route — identity is whatever the caller has already verified (a Supabase
// user id, or a freshly-generated guest id), never client-supplied as-is.
export async function mintLiveKitToken({ identity, name, room }) {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  if (!apiKey || !apiSecret) throw new Error('LiveKit credentials not configured');

  const token = new AccessToken(apiKey, apiSecret, { identity, name, ttl: '2h' });
  token.addGrant({
    roomJoin:       true,
    room,
    canPublish:     true,
    canSubscribe:   true,
    canPublishData: true,
  });
  return token.toJwt();
}
