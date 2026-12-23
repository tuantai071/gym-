import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/app-error";
import * as authUsersService from "./auth-users.service";

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const payload = authUsersService.loginSchema.parse(req.body);
    const result = await authUsersService.login(payload);
    res.status(200).json({
      success: true,
      message: "Đăng nhập thành công.",
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await authUsersService.getMe(req.user!.userId);
    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (err) {
    next(err);
  }
}

// TODO (Nguyễn Duy Minh): Triển khai đăng ký tài khoản Member mới
export async function register(
  _req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  next(
    new AppError(
      501,
      "Chức năng đăng ký tài khoản đang được phát triển (TODO - Nguyễn Duy Minh).",
      "NOT_IMPLEMENTED"
    )
  );
}

// TODO (Nguyễn Duy Minh): Triển khai lấy danh sách users cho Admin/PT
export async function listUsers(
  _req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  next(
    new AppError(
      501,
      "Chức năng danh sách người dùng đang được phát triển (TODO - Nguyễn Duy Minh).",
      "NOT_IMPLEMENTED"
    )
  );
}

// TODO (Nguyễn Duy Minh): Triển khai tạo hồ sơ PT (kích hoạt Trigger trg_validate_pt_role)
export async function createPtProfile(
  _req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  next(
    new AppError(
      501,
      "Chức năng tạo hồ sơ PT đang được phát triển (TODO - Nguyễn Duy Minh).",
      "NOT_IMPLEMENTED"
    )
  );
}
