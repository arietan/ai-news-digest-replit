import { Router, type IRouter } from "express";
import healthRouter from "./health";
import digestsRouter from "./digests";
import articlesRouter from "./articles";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(digestsRouter);
router.use(articlesRouter);
router.use(statsRouter);

export default router;
