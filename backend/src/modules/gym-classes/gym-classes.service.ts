import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { AuthUser } from "../../middlewares/auth.middleware";
import { AppError } from "../../utils/app-error";

export const listGymClassesQuerySchema = z.object({
  status: z.enum(["Scheduled", "Completed", "Cancelled"]).optional(),
  instructorId: z.coerce.number().int().positive().optional(),
  upcoming: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export const createGymClassSchema = z
  .object({
    className: z.string().trim().min(2).max(100),
    instructorId: z.coerce.number().int().positive(),
    maxCapacity: z.coerce.number().int().positive(),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: "Thời gian kết thúc phải sau thời gian bắt đầu.",
    path: ["endTime"],
  });

export const classMembershipBodySchema = z.object({
  membershipId: z.coerce.number().int().positive(),
});

export type ListGymClassesQuery = z.infer<typeof listGymClassesQuerySchema>;
export type CreateGymClassInput = z.infer<typeof createGymClassSchema>;

interface ClassFillRateRow {
  class_id: number;
  class_name: string;
  instructor_id: number;
  instructor_name: string;
  start_time: Date;
  end_time: Date;
  status: string;
  max_capacity: number;
  enrolled_count: number;
  remaining_slots: number;
  fill_rate_percent: number;
}

function mapClassFillRate(row: ClassFillRateRow) {
  return {
    id: row.class_id,
    className: row.class_name,
    instructorId: row.instructor_id,
    instructorName: row.instructor_name,
    startTime: row.start_time,
    endTime: row.end_time,
    status: row.status,
    maxCapacity: row.max_capacity,
    enrolledCount: row.enrolled_count,
    remainingSlots: row.remaining_slots,
    fillRatePercent: row.fill_rate_percent,
  };
}

export async function listGymClasses(query: ListGymClassesQuery) {
  const conditions: Prisma.Sql[] = [];

  if (query.status) {
    conditions.push(Prisma.sql`v.status = ${query.status}`);
  }
  if (query.instructorId) {
    conditions.push(Prisma.sql`gc.instructor_id = ${query.instructorId}::INT`);
  }
  if (query.upcoming) {
    conditions.push(Prisma.sql`v.start_time >= NOW()`);
  }

  const whereClause =
    conditions.length > 0
      ? Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`
      : Prisma.empty;

  const rows = await prisma.$queryRaw<ClassFillRateRow[]>`
    SELECT
      v.class_id::INT,
      v.class_name,
      gc.instructor_id::INT AS instructor_id,
      v.instructor_name,
      v.start_time,
      v.end_time,
      v.status,
      v.max_capacity::INT,
      v.enrolled_count::INT,
      v.remaining_slots::INT,
      v.fill_rate_percent::FLOAT
    FROM v_class_fill_rate v
    JOIN gym_classes gc ON gc.id = v.class_id
    ${whereClause}
    ORDER BY v.start_time ASC
  `;

  return rows.map(mapClassFillRate);
}

export async function getGymClassById(classId: number, user?: AuthUser) {
  const rows = await prisma.$queryRaw<ClassFillRateRow[]>`
    SELECT
      v.class_id::INT,
      v.class_name,
      gc.instructor_id::INT AS instructor_id,
      v.instructor_name,
      v.start_time,
      v.end_time,
      v.status,
      v.max_capacity::INT,
      v.enrolled_count::INT,
      v.remaining_slots::INT,
      v.fill_rate_percent::FLOAT
    FROM v_class_fill_rate v
    JOIN gym_classes gc ON gc.id = v.class_id
    WHERE v.class_id = ${classId}::INT
  `;

  if (rows.length === 0) {
    throw new AppError(404, "Không tìm thấy lớp học nhóm.", "CLASS_NOT_FOUND");
  }

  const classDetail = mapClassFillRate(rows[0]);

  if (user && (user.role === "Admin" || user.role === "PT")) {
    const registrations = await prisma.classRegistration.findMany({
      where: { classId },
      orderBy: { registeredAt: "asc" },
      include: {
        membership: {
          select: {
            id: true,
            user: {
              select: { id: true, fullName: true, phone: true, email: true },
            },
          },
        },
      },
    });

    return {
      ...classDetail,
      registrations,
    };
  }

  return classDetail;
}

export async function createGymClass(input: CreateGymClassInput) {
  const inserted = await prisma.$queryRaw<
    Array<{
      id: number;
      class_name: string;
      instructor_id: number;
      max_capacity: number;
      start_time: Date;
      end_time: Date;
      status: string;
    }>
  >`
    INSERT INTO gym_classes (class_name, instructor_id, max_capacity, start_time, end_time, status)
    VALUES (
      ${input.className},
      ${input.instructorId}::INT,
      ${input.maxCapacity}::INT,
      ${input.startTime}::TIMESTAMPTZ,
      ${input.endTime}::TIMESTAMPTZ,
      'Scheduled'
    )
    RETURNING id, class_name, instructor_id, max_capacity, start_time, end_time, status
  `;

  const row = inserted[0];
  return {
    id: row.id,
    className: row.class_name,
    instructorId: row.instructor_id,
    maxCapacity: row.max_capacity,
    startTime: row.start_time,
    endTime: row.end_time,
    status: row.status,
  };
}

export async function registerGymClass(
  user: AuthUser,
  classId: number,
  membershipId: number
) {
  const membership = await prisma.membership.findUnique({
    where: { id: membershipId },
    select: { id: true, userId: true },
  });

  if (!membership) {
    throw new AppError(
      404,
      "Không tìm thấy thẻ hội viên.",
      "MEMBERSHIP_NOT_FOUND"
    );
  }

  if (user.role === "Member" && membership.userId !== user.userId) {
    throw new AppError(
      403,
      "Bạn không thể dùng thẻ hội viên của người khác để đăng ký lớp.",
      "FORBIDDEN"
    );
  }

  const rows = await prisma.$queryRaw<Array<{ registration_id: number }>>`
    SELECT fn_register_gym_class(${classId}::INT, ${membershipId}::INT)::INT AS registration_id
  `;

  return {
    registrationId: rows[0].registration_id,
    classId,
    membershipId,
    status: "Confirmed",
  };
}

export async function cancelClassRegistration(
  user: AuthUser,
  classId: number,
  membershipId: number
) {
  const membership = await prisma.membership.findUnique({
    where: { id: membershipId },
    select: { id: true, userId: true },
  });

  if (!membership) {
    throw new AppError(
      404,
      "Không tìm thấy thẻ hội viên.",
      "MEMBERSHIP_NOT_FOUND"
    );
  }

  if (user.role === "Member" && membership.userId !== user.userId) {
    throw new AppError(
      403,
      "Bạn không có quyền hủy đăng ký lớp của thẻ hội viên khác.",
      "FORBIDDEN"
    );
  }

  const registration = await prisma.classRegistration.findUnique({
    where: {
      classId_membershipId: {
        classId,
        membershipId,
      },
    },
  });

  if (!registration) {
    throw new AppError(
      404,
      "Không tìm thấy lượt đăng ký lớp học này.",
      "REGISTRATION_NOT_FOUND"
    );
  }

  if (registration.status !== "Confirmed") {
    throw new AppError(
      400,
      `Không thể hủy đăng ký đang ở trạng thái "${registration.status}".`,
      "INVALID_REGISTRATION_STATUS"
    );
  }

  return prisma.classRegistration.update({
    where: { id: registration.id },
    data: { status: "Cancelled" },
  });
}
