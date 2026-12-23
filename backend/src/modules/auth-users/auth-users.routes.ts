import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware";
import * as authUsersController from "./auth-users.controller";

const router = Router();

router.post("/login", authUsersController.login);
router.get("/me", authenticate, authUsersController.getMe);

// TODO (Nguyễn Duy Minh): Hoàn thiện các endpoint phân hệ Tài khoản & Hồ sơ PT
router.post("/register", authUsersController.register);
router.get(
  "/users",
  authenticate,
  authorize("Admin"),
  authUsersController.listUsers
);
router.post(
  "/pt-profiles",
  authenticate,
  authorize("Admin"),
  authUsersController.createPtProfile
);

export default router;
