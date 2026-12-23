import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/app-error";

// TODO (Đinh Tuấn Tài): Triển khai phân hệ Thống kê Admin & Báo cáo
// 1. getMonthlyRevenue: SELECT revenue_month, payment_method, total_transactions::INT, total_revenue::FLOAT FROM v_monthly_revenue
// 2. getTopPts: SELECT pt_id::INT, pt_name, specialty, experience_years::INT, total_1on1_sessions::INT, total_group_classes::INT, total_teaching_sessions::INT FROM v_top_pts
// 3. getClassFillRate: SELECT ... FROM v_class_fill_rate (nhớ ép ::INT / ::FLOAT tránh lỗi BigInt JSON)

export async function getPlaceholder() {
  void prisma;
  throw new AppError(
    501,
    "Phân hệ Thống kê Admin đang chờ phát triển (TODO - Đinh Tuấn Tài).",
    "NOT_IMPLEMENTED"
  );
}
