import { after, NextResponse, type NextRequest } from "next/server";
import { runSync, verifyNotification } from "@/server/google/sync";

/**
 * Google push notification. It carries no event data: it only says "something changed".
 * Trusted only when the channel id and secret token match; then a pull runs after the reply.
 */
export async function POST(request: NextRequest) {
  const ok = await verifyNotification(request.headers.get("x-goog-channel-id"), request.headers.get("x-goog-channel-token"));
  if (!ok) return new NextResponse(null, { status: 404 });
  if (request.headers.get("x-goog-resource-state") !== "sync") {
    after(async () => {
      await runSync({ pull: true });
    });
  }
  return new NextResponse(null, { status: 204 });
}
