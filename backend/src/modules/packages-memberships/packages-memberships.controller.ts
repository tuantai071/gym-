import { NextFunction, Request, Response } from "express";
import * as packagesMembershipsService from "./packages-memberships.service";

// TODO (Nguyễn Huyền Trang): Viết controller cho packages & memberships
export async function notImplemented(
  _req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await packagesMembershipsService.getPlaceholder();
  } catch (err) {
    next(err);
  }
}
