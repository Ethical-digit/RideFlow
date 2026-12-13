import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import publicRouter from "./public";
import paymentsRouter from "./payments";
import queueRouter from "./queue";
import staffRouter from "./staff";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(publicRouter);
router.use(paymentsRouter);
router.use(queueRouter);
router.use(staffRouter);
router.use(adminRouter);

export default router;
