import { Clock, RefreshCw, UserCheck, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api, getApiErrorMessage } from "../services/api";
import { ApiResponse } from "../types/auth";

interface GymClassItem {
  id: number;
  className: string;
  instructorId: number;
  instructorName: string;
  startTime: string;
  endTime: string;
  status: "Scheduled" | "Completed" | "Cancelled";
  maxCapacity: number;
  enrolledCount: number;
  remainingSlots: number;
  fillRatePercent: number;
}

const STATUS_FILTERS: Array<{ label: string; value: string }> = [
  { label: "Tất cả", value: "" },
  { label: "Sắp diễn ra (Scheduled)", value: "Scheduled" },
  { label: "Đã hoàn thành (Completed)", value: "Completed" },
  { label: "Đã hủy (Cancelled)", value: "Cancelled" },
];

function formatTimeRange(startIso: string, endIso: string) {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const dateStr = new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
  }).format(start);
  const timeFmt = new Intl.DateTimeFormat("vi-VN", {
    timeStyle: "short",
  });
  return `${dateStr} • ${timeFmt.format(start)} - ${timeFmt.format(end)}`;
}

export function GymClassesPage() {
  const [classes, setClasses] = useState<GymClassItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchClasses = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.get<ApiResponse<GymClassItem[]>>("/gym-classes", {
        params: statusFilter ? { status: statusFilter } : undefined,
      });
      setClasses(res.data.data);
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void fetchClasses();
  }, [fetchClasses]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <Users className="h-6 w-6 text-emerald-600" />
            <span>Lớp học nhóm</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Dữ liệu trực tiếp từ SQL View <code>v_class_fill_rate</code> qua{" "}
            <code>GET /api/gym-classes</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
          >
            {STATUS_FILTERS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void fetchClasses()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* TODO (Hoàng Minh Tuyền): Nối nút đăng ký lớp gọi POST /api/gym-classes/:id/register */}
      <div className="rounded-xl border border-dashed border-sky-300 bg-sky-50/70 px-4 py-3 text-sm text-sky-900">
        <strong>TODO (Hoàng Minh Tuyền):</strong> Gắn nút Đăng ký / Hủy đăng ký
        lớp gọi <code>POST /api/gym-classes/:id/register</code> (kích hoạt{" "}
        <code>fn_register_gym_class</code> khóa dòng chống vượt sức chứa) và
        Modal tạo lớp mới cho Admin.
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Đang tải danh sách lớp học nhóm...
        </div>
      ) : classes.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Không có lớp học nào khớp bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((cls) => {
            const percent = Math.min(100, Math.max(0, cls.fillRatePercent));
            return (
              <div
                key={cls.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">
                      {cls.className}
                    </h2>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      {cls.status}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-sm text-slate-600">
                    <p className="flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-slate-400" />
                      <span>HLV: {cls.instructorName}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-slate-400" />
                      <span>{formatTimeRange(cls.startTime, cls.endTime)}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-600">
                      Sức chứa: {cls.enrolledCount}/{cls.maxCapacity} học viên (
                      {cls.fillRatePercent}%)
                    </span>
                    <span className="font-semibold text-emerald-700">
                      Còn {cls.remainingSlots} chỗ
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
