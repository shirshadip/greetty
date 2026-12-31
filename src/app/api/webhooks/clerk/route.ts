import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { NextResponse, type NextRequest } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { deleteClerkUser, upsertClerkUser } from "@/lib/auth";

/**
 * Verified Clerk webhook handler.
 * Syncs Clerk users into Neon's `users` table without ever storing email addresses.
 *
 * Subscribe in Clerk Dashboard -> Webhooks to:
 *  - user.created
 *  - user.updated
 *  - user.deleted
 */
export async function POST(req: NextRequest) {
  if (!process.env.CLERK_WEBHOOK_SIGNING_SECRET) {
    return NextResponse.json(
      { error: "CLERK_WEBHOOK_SIGNING_SECRET is not configured" },
      { status: 500 },
    );
  }

  let evt;
  try {
    evt = await verifyWebhook(req);
  } catch (err) {
    console.error("[clerk-webhook] Signature verification failed:", err);
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 400 },
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured" },
      { status: 500 },
    );
  }

  try {
    switch (evt.type) {
      case "user.created":
      case "user.updated": {
        await upsertClerkUser({
          id: evt.data.id,
          username: evt.data.username,
          firstName: evt.data.first_name,
          lastName: evt.data.last_name,
          imageUrl: evt.data.image_url,
        });
        break;
      }
      case "user.deleted": {
        if (evt.data.id) {
          await deleteClerkUser(evt.data.id);
        }
        break;
      }
      default:
        break;
    }

    return NextResponse.json({ received: true, type: evt.type });
  } catch (err) {
    console.error("[clerk-webhook] Failed to process event:", evt.type, err);
    return NextResponse.json(
      { error: "Failed to process webhook event" },
      { status: 500 },
    );
  }
}
