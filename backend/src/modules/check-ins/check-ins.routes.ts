import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware";
import * as checkInsController from "./check-ins.controller";

const router = Router();

router.use(authenticate);

// TODO (Nguyễn Duy Minh): Hoàn thiện các route điểm danh
router.get("/", checkInsController.notImplemented);
router.post(
  "/",
  authorize("PT", "Admin"),
  checkInsController.notImplemented
);
router.patch(
  "/:id/check-out",
  authorize("PT", "Admin"),
  checkInsController.notImplemented
);

export default router;
