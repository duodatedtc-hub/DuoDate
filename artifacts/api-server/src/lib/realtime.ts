import type { IncomingMessage, Server } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { verifyToken } from "@clerk/express";
import { eq } from "drizzle-orm";
import { db, accounts, accountMembers } from "@workspace/db";
import { logger } from "./logger";

/**
 * Realtime push channel (WebSocket) so chat messages, read receipts and
 * activity (bell) events reach the app instantly instead of waiting for the
 * next poll. The client keeps polling as a fallback when this drops.
 */

export type RealtimeEvent =
  | { type: "message"; message: Record<string, unknown> }
  | { type: "read"; peerId: string; readAt: string }
  | { type: "activity" };

const socketsByAccount = new Map<string, Set<WebSocket>>();

/** Push an event to every open socket for `accountId` (best-effort). */
export function publish(accountId: string, event: RealtimeEvent): void {
  const set = socketsByAccount.get(accountId);
  if (!set || set.size === 0) return;
  const payload = JSON.stringify(event);
  for (const ws of set) {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(payload);
      } catch {
        /* best effort */
      }
    }
  }
}

function register(accountId: string, ws: WebSocket): void {
  let set = socketsByAccount.get(accountId);
  if (!set) {
    set = new Set();
    socketsByAccount.set(accountId, set);
  }
  set.add(ws);
  ws.on("close", () => {
    set!.delete(ws);
    if (set!.size === 0) socketsByAccount.delete(accountId);
  });
}

async function resolveAccountId(token: string): Promise<string | null> {
  const claims = await verifyToken(token, {
    secretKey: process.env.CLERK_SECRET_KEY,
  });
  const clerkUserId = (claims as { userId?: string }).userId || claims.sub;
  if (!clerkUserId) return null;
  const account = await db.query.accounts.findFirst({
    where: eq(accounts.clerkUserId, clerkUserId),
  });
  if (account) return account.id;
  const member = await db.query.accountMembers.findFirst({
    where: eq(accountMembers.clerkUserId, clerkUserId),
  });
  return member?.accountId ?? null;
}

/** Attach the realtime WebSocket endpoint (`/api/realtime`) to the HTTP server. */
export function attachRealtime(server: Server): void {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", async (req: IncomingMessage, socket, head) => {
    let pathname = "";
    let token = "";
    try {
      const url = new URL(req.url ?? "", "http://localhost");
      pathname = url.pathname;
      token = url.searchParams.get("token") ?? "";
    } catch {
      /* fall through to destroy below */
    }
    if (pathname !== "/api/realtime") {
      socket.destroy();
      return;
    }
    let accountId: string | null = null;
    try {
      accountId = token ? await resolveAccountId(token) : null;
    } catch {
      accountId = null;
    }
    if (!accountId) {
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      register(accountId!, ws);
      // Heartbeat: terminate dead connections so the registry stays clean
      // and the client falls back to polling + reconnect.
      let alive = true;
      ws.on("pong", () => {
        alive = true;
      });
      const heartbeat = setInterval(() => {
        if (!alive) {
          ws.terminate();
          return;
        }
        alive = false;
        try {
          ws.ping();
        } catch {
          ws.terminate();
        }
      }, 30_000);
      ws.on("close", () => clearInterval(heartbeat));
      ws.on("error", () => {});
    });
  });

  logger.info("Realtime WebSocket endpoint attached at /api/realtime");
}
