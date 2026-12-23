import { QrCode } from "lucide-react";

const TODO_ITEMS = [
  "Màn hình Check-in cho PT/Admin: chọn hội viên hoặc lịch PT / lớp nhóm đã Confirmed để xác nhận điểm danh (POST /api/check-ins).",
  "Hiển thị kết quả Trigger trg_after_check_in: tự trừ 1 buổi, chuyển thẻ về Expired khi sessions_left = 0, đổi booking sang Completed / Attended.",
  "Nút Check-out cập nhật check_out_time (PATCH /api/check-ins/:id/check-out) và bảng lịch sử điểm danh.",
];

export function CheckInsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <QrCode className="h-6 w-6 text-emerald-600" />
          <span>Điểm danh Check-in / Check-out</span>
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Phân hệ phụ trách: <strong>Nguyễn Duy Minh</strong>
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
