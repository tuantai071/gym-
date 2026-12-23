import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware";
import * as gymClassesController from "./gym-classes.controller";

const router = Router();

router.get("/", gymClassesController.listGymClasses);
router.get("/:id", gymClassesController.getGymClassById);

router.post(
  "/",
  authenticate,
  authorize("Admin"),
  gymClassesController.createGymClass
);
router.post(
  "/:id/register",
  authenticate,
  authorize("Member", "Admin"),
  gymClassesController.registerGymClass
);
router.patch(
  "/:id/cancel-registration",
  authenticate,
  authorize("Member", "Admin"),
  gymClassesController.cancelClassRegistration
);

export default router;
