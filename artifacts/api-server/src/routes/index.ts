import { Router, type IRouter } from "express";
import healthRouter from "./health";
import accountRouter from "./account";
import discoveryRouter from "./discovery";
import founderRouter from "./founder";
import storageRouter from "./storage";
import contentRouter from "./content";
import safetyRouter from "./safety";

const router: IRouter = Router();

router.use(healthRouter);
router.use(accountRouter);
router.use(discoveryRouter);
router.use(founderRouter);
router.use(storageRouter);
router.use(contentRouter);
router.use(safetyRouter);

export default router;
