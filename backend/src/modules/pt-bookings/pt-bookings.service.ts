import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { AuthUser } from "../../middlewares/auth.middleware";
import { AppError } from "../../utils/app-error";

export const listPtBookingsQuerySchema = z.object({
  ptId: z.coerce.number().int().positive().optional(),
  status: z.enum(["Pending", "Confirmed", "Cancelled", "Completed"]).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const ptScheduleQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const createPtBookingSchema = z
  .object({
    membershipId: z.coerce.number().int().positive(),
    ptId: z.coerce.number().int().positive(),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: "Thời gian kết thúc phải sau thời gian bắt đầu.",
    path: ["endTime"],
  });

export type ListPtBookingsQuery = z.infer<typeof listPtBookingsQuerySchema>;
export type CreatePtBookingInput = z.infer<typeof createPtBookingSchema>;

export async function listPtBookings(
  user: AuthUser,
  query: ListPtBookingsQuery
) {
  const where: Prisma.PtBookingWhereInput = {};

  if (user.role === "Member") {
    where.membership = { userId: user.userId };
    if (query.ptId) {
      where.ptId = query.ptId;
    }
  } else if (user.role === "PT") {
    if (query.ptId) {
      where.ptId = query.ptId;
    } else {
      where.pt = { userId: user.userId };
    }
  } else if (query.ptId) {
    where.ptId = query.ptId;
  }

  if (query.status) {
    where.status = query.status;
  }

  if (query.from || query.to) {
    where.startTime = {
      ...(query.from ? { gte: query.from } : {}),
      ...(query.to ? { lte: query.to } : {}),
    };
  }

  return prisma.ptBooking.findMany({
    where,
    orderBy: { startTime: "asc" },
    include: {
      pt: {
        include: {
          user: {
            select: { id: true, fullName: true },
          },
        },
      },
      membership: {
        select: {
          id: true,
          userId: true,
          status: true,
          sessionsLeft: true,
          user: {
            select: { id: true, fullName: true, phone: true },
          },
          package: {
            select: { id: true, name: true, packageType: true },
          },
        },
      },
    },
  });
}

export async function getPtSchedule(
  ptId: number,
  from?: Date,
  to?: Date
) {
  const ptProfile = await prisma.ptProfile.findUnique({
    where: { id: ptId },
    include: {
      user: { select: { id: true, fullName: true } },
    },
  });

  if (!ptProfile) {
    throw new AppError(404, "Không tìm thấy huấn luyện viên.", "PT_NOT_FOUND");
  }

  const rangeStart = from ?? new Date();
  const rangeEnd =
    to ?? new Date(rangeStart.getTime() + 30 * 24 * 60 * 60 * 1000);

  const [ptBookings, gymClasses] = await Promise.all([
    prisma.ptBooking.findMany({
      where: {
        ptId,
        status: { in: ["Pending", "Confirmed"] },
        startTime: { lt: rangeEnd },
        endTime: { gt: rangeStart },
      },
      select: {
        id: true,
        startTime: true,
        endTime: true,
        status: true,
      },
      orderBy: { startTime: "asc" },
    }),
    prisma.gymClass.findMany({
      where: {
        instructorId: ptId,
        status: "Scheduled",
        startTime: { lt: rangeEnd },
        endTime: { gt: rangeStart },
      },
      select: {
        id: true,
        className: true,
        startTime: true,
        endTime: true,
        status: true,
      },
      orderBy: { startTime: "asc" },
    }),
  ]);

  const busySlots = [
    ...ptBookings.map((b) => ({
      id: `pt-booking-${b.id}`,
      source: "pt_booking" as const,
      title: "Bận (Lịch PT 1-1)",
      start: b.startTime,
      end: b.endTime,
      status: b.status,
    })),
    ...gymClasses.map((c) => ({
      id: `gym-class-${c.id}`,
      source: "gym_class" as const,
      title: `Dạy lớp: ${c.className}`,
      start: c.startTime,
      end: c.endTime,
      status: c.status,
    })),
  ].sort((a, b) => a.start.getTime() - b.start.getTime());

  return {
    pt: {
      id: ptProfile.id,
      fullName: ptProfile.user.fullName,
      specialty: ptProfile.specialty,
      isActive: ptProfile.isActive,
    },
    from: rangeStart,
    to: rangeEnd,
    busySlots,
  };
}

export async function createPtBooking(
  user: AuthUser,
  input: CreatePtBookingInput
) {
  return prisma.$transaction(async (tx) => {
    // Khoa dong PT truoc de dong bo thu tu khoa voi Trigger trg_check_pt_booking_rules
    const ptRows = await tx.$queryRaw<
      Array<{ id: number; is_active: boolean }>
    >`
      SELECT id, is_active
      FROM pt_profiles
      WHERE id = ${input.ptId}::INT
      FOR UPDATE
    `;

    if (ptRows.length === 0) {
      throw new AppError(
        404,
        "Không tìm thấy huấn luyện viên.",
        "PT_NOT_FOUND"
      );
    }

    if (!ptRows[0].is_active) {
      throw new AppError(
        400,
        "Huấn luyện viên này hiện đã ngừng nhận lịch dạy.",
        "PT_INACTIVE"
      );
    }

    // Khoa dong the hoi vien & kiem tra quyen so huu neu la Member
    const membershipRows = await tx.$queryRaw<
      Array<{ id: number; user_id: number; status: string }>
    >`
      SELECT id, user_id, status
      FROM memberships
      WHERE id = ${input.membershipId}::INT
      FOR UPDATE
    `;

    if (membershipRows.length === 0) {
      throw new AppError(
        404,
        "Không tìm thấy thẻ hội viên.",
        "MEMBERSHIP_NOT_FOUND"
      );
    }

    if (user.role === "Member" && membershipRows[0].user_id !== user.userId) {
      throw new AppError(
        403,
        "Bạn không thể đặt lịch bằng thẻ hội viên của người khác.",
        "FORBIDDEN"
      );
    }

    // Dung Raw SQL INSERT de PostgreSQL Trigger (P0001) & Exclusion Constraint (23P01) phat huy truc tiep
    const inserted = await tx.$queryRaw<
      Array<{
        id: number;
        membership_id: number;
        pt_id: number;
        start_time: Date;
        end_time: Date;
        status: string;
        created_at: Date;
      }>
    >`
      INSERT INTO pt_bookings (membership_id, pt_id, start_time, end_time, status)
      VALUES (
        ${input.membershipId}::INT,
        ${input.ptId}::INT,
        ${input.startTime}::TIMESTAMPTZ,
        ${input.endTime}::TIMESTAMPTZ,
        'Confirmed'
      )
      RETURNING id, membership_id, pt_id, start_time, end_time, status, created_at
    `;

    const row = inserted[0];
    return {
      id: row.id,
      membershipId: row.membership_id,
      ptId: row.pt_id,
      startTime: row.start_time,
      endTime: row.end_time,
      status: row.status,
      createdAt: row.created_at,
    };
  });
}

export async function cancelPtBooking(user: AuthUser, bookingId: number) {
  const booking = await prisma.ptBooking.findUnique({
    where: { id: bookingId },
    include: {
      membership: { select: { userId: true } },
      pt: { select: { userId: true } },
    },
  });

  if (!booking) {
    throw new AppError(404, "Không tìm thấy lịch đặt PT.", "NOT_FOUND");
  }

  const isOwnerMember =
    user.role === "Member" && booking.membership.userId === user.userId;
  const isAssignedPt = user.role === "PT" && booking.pt.userId === user.userId;

  if (user.role !== "Admin" && !isOwnerMember && !isAssignedPt) {
    throw new AppError(
      403,
      "Bạn không có quyền hủy lịch đặt PT này.",
      "FORBIDDEN"
    );
  }

  if (booking.status !== "Pending" && booking.status !== "Confirmed") {
    throw new AppError(
      400,
      `Không thể hủy lịch đang ở trạng thái "${booking.status}".`,
      "INVALID_BOOKING_STATUS"
    );
  }

  return prisma.ptBooking.update({
    where: { id: bookingId },
    data: { status: "Cancelled" },
  });
}
