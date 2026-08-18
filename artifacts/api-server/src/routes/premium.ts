import { Router, type IRouter } from "express";
import { requireAuth } from "../middlewares/auth";
import { getPremiumStatus } from "../lib/premium";

const router: IRouter = Router();

/**
 * Server-verified Premium status for the signed-in account.
 * Sources: an active RevenueCat "premium" entitlement, or an unexpired
 * Founder Programme claim (12 months from claim date).
 */
router.get("/premium/status", requireAuth, async (req, res) => {
  res.json(await getPremiumStatus(req.accountId!));
});

export default router;
