import { BarChart3 } from "lucide-react";

const TODO_ITEMS = [
  "Cài Recharts / Chart.js và vẽ biểu đồ doanh thu theo tháng & phương thức thanh toán từ SQL View v_monthly_revenue.",
  "Bảng & biểu đồ Top PT có nhiều buổi dạy nhất từ SQL View v_top_pts.",
  "Biểu đồ tỷ lệ lấp đầy các lớp học nhóm từ SQL View v_class_fill_rate.",
  "Giao diện quản trị tài khoản người dùng & hồ sơ PT (kết hợp phân hệ auth-users).",
];

export function AdminStatsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <BarChart3 className="h-6 w-6 text-emerald-600" />
          <span>Thống kê &amp; Báo cáo Admin</span>
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Phân hệ phụ trách: <strong>Đinh Tuấn Tài</strong>
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Checklist triển khai Frontend (TODO)
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
          {TODO_ITEMS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
