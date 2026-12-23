import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/app-error";

export const loginSchema = z.object({
  email: z.string().trim().email("Email không đúng định dạng."),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

export type LoginInput = z.infer<typeof loginSchema>;

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
    include: {
      ptProfile: {
        select: {
          id: true,
          specialty: true,
          experienceYears: true,
          isActive: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError(
      401,
      "Email hoặc mật khẩu không chính xác.",
      "INVALID_CREDENTIALS"
    );
  }

  const isPasswordValid = await bcrypt.compare(
    input.password,
    user.passwordHash
  );
  if (!isPasswordValid) {
    throw new AppError(
      401,
      "Email hoặc mật khẩu không chính xác.",
      "INVALID_CREDENTIALS"
    );
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError(
      500,
      "Chưa cấu hình JWT_SECRET trên máy chủ.",
      "JWT_CONFIG_ERROR"
    );
  }

  const expiresIn = (process.env.JWT_EXPIRES_IN ||
    "7d") as jwt.SignOptions["expiresIn"];

  const token = jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    },
    secret,
    { expiresIn }
  );

  return {
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
      ptProfile: user.ptProfile,
    },
  };
}

export async function getMe(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
      ptProfile: {
        select: {
          id: true,
          specialty: true,
          experienceYears: true,
          bio: true,
          isActive: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError(404, "Không tìm thấy người dùng.", "USER_NOT_FOUND");
  }

  return user;
}
