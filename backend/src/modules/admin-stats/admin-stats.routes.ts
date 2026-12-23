import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware";
import * as adminStatsController from "./admin-stats.controller";

const router = Router();

router.use(authenticate, authorize("Admin"));

// TODO (Đinh Tuấn Tài): Hoàn thiện các route báo cáo
router.get("/revenue", adminStatsController.notImplemented);
router.get("/top-pts", adminStatsController.notImplemented);
router.get("/class-fill-rate", adminStatsController.notImplemented);

export default router;
