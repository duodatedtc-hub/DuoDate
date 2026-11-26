import { Router, type IRouter } from "express";
import healthRouter from "./health";
import accountRouter from "./account";
import invitationRouter from "./invitations";
import discoveryRouter from "./discovery";
import founderRouter from "./founder";
import storageRouter from "./storage";
import contentRouter from "./content";
import safetyRouter from "./safety";
import chatRouter from "./chat";
import premiumRouter from "./premium";
import legalRouter from "./legal";
import webhooksRouter from "./webhooks";

const router: IRouter = Router();

router.use(healthRouter);
router.use(accountRouter);
router.use(invitationRouter);
router.use(discoveryRouter);
router.use(founderRouter);
router.use(storageRouter);
router.use(contentRouter);
router.use(safetyRouter);
router.use(chatRouter);
router.use(premiumRouter);
router.use(legalRouter);
router.use(webhooksRouter);

export default router;
