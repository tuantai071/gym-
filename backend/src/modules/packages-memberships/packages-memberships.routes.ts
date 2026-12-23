import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware";
import * as packagesMembershipsController from "./packages-memberships.controller";

const router = Router();

// TODO (Nguyễn Huyền Trang): Mở và hoàn thiện các route bên dưới
router.get("/packages", packagesMembershipsController.notImplemented);
router.post(
  "/packages",
  authenticate,
  authorize("Admin"),
  packagesMembershipsController.notImplemented
);
router.post(
  "/purchase",
  authenticate,
  authorize("Member", "Admin"),
  packagesMembershipsController.notImplemented
);
router.get(
  "/my-memberships",
  authenticate,
  packagesMembershipsController.notImplemented
);

export default router;
