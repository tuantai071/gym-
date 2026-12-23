import { CreditCard } from "lucide-react";

const TODO_ITEMS = [
  "Hiển thị bảng giá các gói tập (Monthly, Session, PT_1on1) từ GET /api/packages-memberships/packages.",
  "Form mua / gia hạn gói tập + chọn phương thức thanh toán (POST /api/packages-memberships/purchase) thực thi ACID Transaction.",
  "Danh sách thẻ hội viên của tôi kèm trạng thái thực tế từ SQL View v_memberships_effective_status.",
  "Trang quản trị gói tập cho Admin (tạo mới, chỉnh giá, bật/tắt is_active).",
];

export function PackagesPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <CreditCard className="h-6 w-6 text-emerald-600" />
          <span>Gói tập, Thẻ hội viên &amp; Thanh toán</span>
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Phân hệ phụ trách: <strong>Nguyễn Huyền Trang</strong>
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
