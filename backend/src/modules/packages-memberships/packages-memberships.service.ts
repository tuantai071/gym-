import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/app-error";

// TODO (Nguyễn Huyền Trang): Triển khai phân hệ Gói tập, Thẻ hội viên & Thanh toán
// 1. listPackages / createPackage / updatePackage (bảng packages)
// 2. purchaseMembership: dùng prisma.$transaction + $queryRaw INSERT INTO memberships
//    (không truyền end_date & sessions_left để Trigger trg_init_membership_from_package tự tính)
//    và INSERT INTO payments (snapshot amount = package.price).
// 3. getMyMemberships: truy vấn SQL View v_memberships_effective_status.

export async function getPlaceholder() {
  void prisma;
  throw new AppError(
    501,
    "Phân hệ Gói tập & Thẻ hội viên đang chờ phát triển (TODO - Nguyễn Huyền Trang).",
    "NOT_IMPLEMENTED"
  );
}
