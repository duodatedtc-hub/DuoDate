import { Router, type IRouter } from "express";
import { invalidatePremiumCache } from "../lib/premium";
import { logger } from "../lib/logger";

const router: IRouter = Router();

/**
 * RevenueCat webhook endpoint.
 *
 * RevenueCat delivers subscription lifecycle events here (renewals,
 * expirations, cancellations, refunds, billing issues, etc.). We verify the
 * shared Authorization secret set in the RevenueCat dashboard and then
 * invalidate the server-side premium cache for the affected accountId so the
 * next /premium/status call fetches a fresh result instead of returning a
 * stale cached value.
 *
 * Required env var: REVENUECAT_WEBHOOK_SECRET
 * Set this to the same value you configure in the RevenueCat dashboard under
 * Project → Integrations → Webhooks → Authorization Header.
 */
router.post("/webhooks/revenuecat", (req, res) => {
  // 1. Verify the shared secret — fail closed if not configured.
  const secret = process.env.REVENUECAT_WEBHOOK_SECRET;
  if (!secret) {
    logger.error(
      "REVENUECAT_WEBHOOK_SECRET is not set — rejecting all webhook requests until it is configured",
    );
    res.status(503).json({ error: "Webhook secret not configured" });
    return;
  }

  const authHeader = req.headers["authorization"] ?? "";
  if (authHeader !== secret) {
    logger.warn(
      { hasHeader: !!authHeader },
      "RevenueCat webhook: Authorization header does not match secret",
    );
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  // 2. Parse the event. RevenueCat wraps events in an `event` key.
  //    https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields
  const body = req.body as Record<string, unknown>;
  const event = (body?.event ?? body) as Record<string, unknown>;

  const eventType = event?.type as string | undefined;
  // app_user_id is our accountId (set when identifying the customer).
  const appUserId = event?.app_user_id as string | undefined;
  const aliases = (event?.aliases ?? []) as string[];

  logger.info({ eventType, appUserId }, "RevenueCat webhook received");

  if (!appUserId) {
    logger.warn({ body }, "RevenueCat webhook: missing app_user_id");
    res.sendStatus(200);
    return;
  }

  // 3. Invalidate the cache for every ID associated with this customer so the
  //    next /premium/status call re-checks RevenueCat.
  const idsToInvalidate = new Set([appUserId, ...aliases].filter(Boolean));
  for (const id of idsToInvalidate) {
    invalidatePremiumCache(id);
  }

  res.sendStatus(200);
});

export default router;
