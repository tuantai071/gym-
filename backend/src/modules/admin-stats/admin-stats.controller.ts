import { NextFunction, Request, Response } from "express";
import * as adminStatsService from "./admin-stats.service";

// TODO (Đinh Tuấn Tài): Viết controller cho Thống kê Admin
export async function notImplemented(
  _req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await adminStatsService.getPlaceholder();
  } catch (err) {
    next(err);
  }
}
