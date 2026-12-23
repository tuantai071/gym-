import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/app-error";

// TODO (Nguyễn Duy Minh): Triển khai phân hệ Điểm danh Check-in / Check-out
// 1. checkIn: INSERT INTO check_ins (membership_id, pt_booking_id, class_registration_id, verified_by)
//    -> Trigger trg_after_check_in sẽ tự kiểm tra quyền PT/Admin, khóa dòng memberships FOR UPDATE,
//       trừ 1 buổi (nếu sessions_left về 0 tự đổi sang Expired) và cập nhật Completed/Attended.
// 2. checkOut: UPDATE check_ins SET check_out_time = NOW() WHERE id = ... AND check_out_time IS NULL.
// 3. listCheckIns: lịch sử check-in theo hội viên / PT / Admin.

export async function getPlaceholder() {
  void prisma;
  throw new AppError(
    501,
    "Phân hệ Check-in / Check-out đang chờ phát triển (TODO - Nguyễn Duy Minh).",
    "NOT_IMPLEMENTED"
  );
}
