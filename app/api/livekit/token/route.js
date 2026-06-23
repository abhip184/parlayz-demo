import { AccessToken } from "livekit-server-sdk";

function statementToRoomName(statement) {
  return statement
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const statement = searchParams.get("statement");
  const identity = searchParams.get("identity");
  const name = searchParams.get("name") || identity;

  if (!statement || !identity) {
    return Response.json({ error: "Missing required params: statement, identity" }, { status: 400 });
  }

  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;

  if (!apiKey || !apiSecret) {
    return Response.json({ error: "LiveKit credentials not configured" }, { status: 500 });
  }

  const roomName = statementToRoomName(statement);

  const token = new AccessToken(apiKey, apiSecret, {
    identity,
    name,
    ttl: "2h",
  });

  token.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  const jwt = await token.toJwt();

  return Response.json({ token: jwt, roomName });
}
