import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const existingAdmin = await prisma.user.findUnique({
    where: { email: "admin@gymutt.vn" },
  });

  if (existingAdmin) {
    console.log(
      "[Seed] Dữ liệu mẫu đã tồn tại (admin@gymutt.vn). Bỏ qua bước seed."
    );
    return;
  }

  const defaultPassword = "Password123!";
  const passwordHash = await bcrypt.hash(defaultPassword, 10);

  const summary = await prisma.$transaction(async (tx) => {
    // 1. Tạo 7 tài khoản (1 Admin, 2 PT, 4 Member)
    const admin = await tx.user.create({
      data: {
        fullName: "Trần Văn Dũng",
        email: "admin@gymutt.vn",
        passwordHash,
        phone: "0901000001",
        role: "Admin",
      },
    });
    const ptKhoiUser = await tx.user.create({
      data: {
        fullName: "Nguyễn Minh Khôi",
        email: "pt.khoi@gymutt.vn",
        passwordHash,
        phone: "0901000002",
        role: "PT",
      },
    });
    const ptHaUser = await tx.user.create({
      data: {
        fullName: "Lê Thu Hà",
        email: "pt.ha@gymutt.vn",
        passwordHash,
        phone: "0901000003",
        role: "PT",
      },
    });
    const bao = await tx.user.create({
      data: {
        fullName: "Phạm Quốc Bảo",
        email: "bao.member@gmail.com",
        passwordHash,
        phone: "0902000001",
        role: "Member",
      },
    });
    const anh = await tx.user.create({
      data: {
        fullName: "Vũ Ngọc Anh",
        email: "anh.member@gmail.com",
        passwordHash,
        phone: "0902000002",
        role: "Member",
      },
    });
    const huy = await tx.user.create({
      data: {
        fullName: "Đỗ Gia Huy",
        email: "huy.member@gmail.com",
        passwordHash,
        phone: "0902000003",
        role: "Member",
      },
    });
    const yen = await tx.user.create({
      data: {
        fullName: "Hoàng Hải Yến",
        email: "yen.member@gmail.com",
        passwordHash,
        phone: "0902000004",
        role: "Member",
      },
    });

    // 2. Tạo 2 hồ sơ PT (kích hoạt Trigger trg_validate_pt_role)
    const ptKhoi = await tx.ptProfile.create({
      data: {
        userId: ptKhoiUser.id,
        specialty: "Gym & Tăng cơ giảm mỡ",
        experienceYears: 5,
        bio: "Chứng chỉ NASM, chuyên huấn luyện sức mạnh và hình thể.",
      },
    });
    const ptHa = await tx.ptProfile.create({
      data: {
        userId: ptHaUser.id,
        specialty: "Yoga & Pilates",
        experienceYears: 4,
        bio: "Chuyên Yoga trị liệu cột sống và lớp học nhóm năng lượng.",
      },
    });

    // 3. Tạo 4 gói tập
    const pkgMonthly = await tx.package.create({
      data: {
        name: "Gym Tự Do 1 Tháng",
        packageType: "Monthly",
        durationDays: 30,
        totalSessions: null,
        price: 600000,
      },
    });
    const pkgSession2 = await tx.package.create({
      data: {
        name: "Gói Tập Nhóm 2 Buổi Test",
        packageType: "Session",
        durationDays: 15,
        totalSessions: 2,
        price: 250000,
      },
    });
    const pkgPt12 = await tx.package.create({
      data: {
        name: "Gói PT 1-1 (12 Buổi)",
        packageType: "PT_1on1",
        durationDays: 60,
        totalSessions: 12,
        price: 4800000,
      },
    });
    const pkgPt1 = await tx.package.create({
      data: {
        name: "Gói PT 1-1 (1 Buổi Test)",
        packageType: "PT_1on1",
        durationDays: 30,
        totalSessions: 1,
        price: 450000,
      },
    });

    // 4. Tạo 6 thẻ hội viên qua Raw SQL KHÔNG truyền end_date & sessions_left
    // để Trigger trg_init_membership_from_package tự tính toán
    const insertMembership = async (
      userId: number,
      packageId: number,
      daysOffset: number,
      status: string
    ) => {
      const rows = await tx.$queryRaw<Array<{ id: number }>>`
        INSERT INTO memberships (user_id, package_id, start_date, status)
        VALUES (${userId}::INT, ${packageId}::INT, (CURRENT_DATE + ${daysOffset}::INT), ${status})
        RETURNING id
      `;
      return rows[0].id;
    };

    const memBaoMonthlyId = await insertMembership(bao.id, pkgMonthly.id, 0, "Active");
    const memBaoPtId = await insertMembership(bao.id, pkgPt12.id, 0, "Active");
    const memAnhSessionId = await insertMembership(anh.id, pkgSession2.id, 0, "Active");
    const memHuyPt1Id = await insertMembership(huy.id, pkgPt1.id, 0, "Active");
    const memHuyMonthlyId = await insertMembership(huy.id, pkgMonthly.id, 0, "Active");
    const memYenExpiredId = await insertMembership(yen.id, pkgMonthly.id, -40, "Expired");

    // 5. Tạo 6 giao dịch thanh toán (snapshot giá tại thời điểm mua)
    const now = Date.now();
    const daysAgo = (d: number) => new Date(now - d * 24 * 60 * 60 * 1000);

    await tx.payment.createMany({
      data: [
        {
          membershipId: memBaoMonthlyId,
          amount: 600000,
          paymentMethod: "BankTransfer",
          status: "Paid",
          paidAt: daysAgo(2),
        },
        {
          membershipId: memBaoPtId,
          amount: 4800000,
          paymentMethod: "Card",
          status: "Paid",
          paidAt: daysAgo(2),
        },
        {
          membershipId: memAnhSessionId,
          amount: 250000,
          paymentMethod: "EWallet",
          status: "Paid",
          paidAt: daysAgo(1),
        },
        {
          membershipId: memHuyPt1Id,
          amount: 450000,
          paymentMethod: "Cash",
          status: "Paid",
          paidAt: daysAgo(1),
        },
        {
          membershipId: memHuyMonthlyId,
          amount: 600000,
          paymentMethod: "BankTransfer",
          status: "Paid",
          paidAt: daysAgo(1),
        },
        {
          membershipId: memYenExpiredId,
          amount: 600000,
          paymentMethod: "Cash",
          status: "Paid",
          paidAt: daysAgo(40),
        },
      ],
    });

    // 6. Tạo 2 lớp học nhóm ngày mai (07:00-08:00 HIIT max 10, 18:00-19:00 Yoga max 2)
    const hiitRows = await tx.$queryRaw<Array<{ id: number }>>`
      INSERT INTO gym_classes (class_name, instructor_id, max_capacity, start_time, end_time)
      VALUES (
        'HIIT Đốt Mỡ Sáng',
        ${ptKhoi.id}::INT,
        10,
        ((CURRENT_DATE + 1) + TIME '07:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
        ((CURRENT_DATE + 1) + TIME '08:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
      )
      RETURNING id
    `;
    const yogaRows = await tx.$queryRaw<Array<{ id: number }>>`
      INSERT INTO gym_classes (class_name, instructor_id, max_capacity, start_time, end_time)
      VALUES (
        'Yoga Thư Giãn Tối',
        ${ptHa.id}::INT,
        2,
        ((CURRENT_DATE + 1) + TIME '18:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
        ((CURRENT_DATE + 1) + TIME '19:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
      )
      RETURNING id
    `;

    const hiitClassId = hiitRows[0].id;
    const yogaClassId = yogaRows[0].id;

    // 7. Đăng ký lớp nhóm qua Stored Function fn_register_gym_class (có FOR UPDATE)
    await tx.$executeRaw`SELECT fn_register_gym_class(${hiitClassId}::INT, ${memBaoMonthlyId}::INT)`;
    await tx.$executeRaw`SELECT fn_register_gym_class(${yogaClassId}::INT, ${memAnhSessionId}::INT)`;

    // 8. Đặt 2 lịch PT 1-1 ngày mai
    await tx.$executeRaw`
      INSERT INTO pt_bookings (membership_id, pt_id, start_time, end_time, status)
      VALUES
        (
          ${memBaoPtId}::INT,
          ${ptKhoi.id}::INT,
          ((CURRENT_DATE + 1) + TIME '08:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
          ((CURRENT_DATE + 1) + TIME '09:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
          'Confirmed'
        ),
        (
          ${memHuyPt1Id}::INT,
          ${ptHa.id}::INT,
          ((CURRENT_DATE + 1) + TIME '16:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
          ((CURRENT_DATE + 1) + TIME '17:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
          'Confirmed'
        )
    `;

    // 9. Check-in tập tự do cho Vũ Ngọc Anh (Trigger trg_after_check_in tự trừ 2 -> 1 buổi)
    await tx.$executeRaw`
      INSERT INTO check_ins (membership_id, verified_by, check_in_time, check_out_time)
      VALUES (${memAnhSessionId}::INT, ${ptHaUser.id}::INT, NOW() - INTERVAL '2 hours', NOW() - INTERVAL '1 hour')
    `;

    return {
      adminEmail: admin.email,
      ptKhoiId: ptKhoi.id,
      ptHaId: ptHa.id,
      memBaoPtId,
      hiitClassId,
      yogaClassId,
    };
  });

  console.log("[Seed] Khởi tạo dữ liệu mẫu cho gym_booking_app thành công!");
  console.table([
    { role: "Admin", email: "admin@gymutt.vn", password: defaultPassword },
    { role: "PT", email: "pt.khoi@gymutt.vn", password: defaultPassword },
    { role: "PT", email: "pt.ha@gymutt.vn", password: defaultPassword },
    { role: "Member", email: "bao.member@gmail.com", password: defaultPassword },
    { role: "Member", email: "anh.member@gmail.com", password: defaultPassword },
    { role: "Member", email: "huy.member@gmail.com", password: defaultPassword },
    { role: "Member", email: "yen.member@gmail.com", password: defaultPassword },
  ]);
  console.log("[Seed] IDs tham chiếu:", summary);
}

main()
  .catch((err) => {
    console.error("[Seed Error]", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
