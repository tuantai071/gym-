import { CalendarClock, RefreshCw, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api, getApiErrorMessage } from "../services/api";
import { ApiResponse } from "../types/auth";

interface PtBookingItem {
  id: number;
  membershipId: number;
  ptId: number;
  startTime: string;
  endTime: string;
  status: "Pending" | "Confirmed" | "Cancelled" | "Completed";
  pt: {
    id: number;
    specialty: string;
    user: { id: number; fullName: string };
  };
  membership: {
    id: number;
    userId: number;
    status: string;
    sessionsLeft: number | null;
    user: { id: number; fullName: string; phone: string | null };
    package: { id: number; name: string; packageType: string };
  };
}

const STATUS_BADGE: Record<PtBookingItem["status"], string> = {
  Pending: "bg-amber-100 text-amber-800",
  Confirmed: "bg-emerald-100 text-emerald-700",
  Completed: "bg-sky-100 text-sky-700",
  Cancelled: "bg-slate-200 text-slate-600",
};

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function PtBookingsPage() {
  const [bookings, setBookings] = useState<PtBookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.get<ApiResponse<PtBookingItem[]>>("/pt-bookings");
      setBookings(res.data.data);
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBookings();
  }, [fetchBookings]);

  const handleCancel = async (bookingId: number) => {
    setCancellingId(bookingId);
    setErrorMsg(null);
    try {
      await api.patch(`/pt-bookings/${bookingId}/cancel`);
      await fetchBookings();
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <CalendarClock className="h-6 w-6 text-emerald-600" />
            <span>Đặt lịch PT 1-1</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Dữ liệu trực tiếp từ API <code>/api/pt-bookings</code> (bảo vệ bởi
            Exclusion Constraint &amp; Trigger chống trùng chéo).
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchBookings()}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* TODO (Trần Văn Dũng): Tích hợp FullCalendar + Modal chọn slot POST /api/pt-bookings */}
      <div className="rounded-xl border border-dashed border-emerald-300 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900">
        <strong>TODO (Trần Văn Dũng):</strong> Tích hợp thư viện{" "}
        <code>@fullcalendar/react</code> gọi{" "}
        <code>GET /api/pt-bookings/pt/:ptId/schedule</code> và Modal đặt lịch
        gọi <code>POST /api/pt-bookings</code>.
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Huấn luyện viên</th>
                <th className="px-4 py-3">Hội viên</th>
                <th className="px-4 py-3">Gói tập</th>
                <th className="px-4 py-3">Bắt đầu</th>
                <th className="px-4 py-3">Kết thúc</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    Đang tải danh sách lịch đặt PT...
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    Chưa có lịch đặt PT nào phù hợp với tài khoản hiện tại.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => {
                  const canCancel =
                    b.status === "Pending" || b.status === "Confirmed";
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        #{b.id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {b.pt.user.fullName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {b.pt.specialty}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {b.membership.user.fullName}
                        </p>
                        <p className="text-xs text-slate-500">
                          Thẻ #{b.membershipId}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {b.membership.package.name}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {formatDateTime(b.startTime)}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {formatDateTime(b.endTime)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            STATUS_BADGE[b.status]
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canCancel ? (
                          <button
                            type="button"
                            disabled={cancellingId === b.id}
                            onClick={() => void handleCancel(b.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>
                              {cancellingId === b.id ? "Đang hủy..." : "Hủy lịch"}
                            </span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
