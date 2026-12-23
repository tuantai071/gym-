import { NextFunction, Request, Response } from "express";
import * as checkInsService from "./check-ins.service";

// TODO (Nguyễn Duy Minh): Viết controller cho Check-in / Check-out
export async function notImplemented(
  _req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await checkInsService.getPlaceholder();
  } catch (err) {
    next(err);
  }
}
