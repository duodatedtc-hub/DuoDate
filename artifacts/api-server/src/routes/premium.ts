import { Router, type IRouter } from "express";
import { requireAuth } from "../middlewares/auth";
import { getPremiumStatus, PremiumStatusUnavailableError } from "../lib/premium";

const router: IRouter = Router();

/**
 * Server-verified Premium status for the signed-in account.
 * Sources: an active RevenueCat "premium" entitlement, or an unexpired
 * Founder Programme claim (12 months from claim date).
 */
router.get("/premium/status", requireAuth, async (req, res) => {
  try {
    // A 200 response is an authoritative entitlement decision. Never turn an
    // upstream RevenueCat outage into a false client-side subscription expiry.
    res.json({ ...(await getPremiumStatus(req.accountId!)), verified: true });
  } catch (err) {
    if (err instanceof PremiumStatusUnavailableError) {
      res.status(503).json({ error: "Premium status is temporarily unavailable" });
      return;
    }
    throw err;
  }
});

export default router;
