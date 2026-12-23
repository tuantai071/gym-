import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { MainLayout } from "./components/MainLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./contexts/AuthContext";
import { AdminStatsPage } from "./pages/AdminStatsPage";
import { CheckInsPage } from "./pages/CheckInsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { GymClassesPage } from "./pages/GymClassesPage";
import { LoginPage } from "./pages/LoginPage";
import { PackagesPage } from "./pages/PackagesPage";
import { PtBookingsPage } from "./pages/PtBookingsPage";

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<DashboardPage />} />
            <Route path="/pt-bookings" element={<PtBookingsPage />} />
            <Route path="/gym-classes" element={<GymClassesPage />} />
            <Route
              path="/packages"
              element={
                <ProtectedRoute allowedRoles={["Admin", "Member"]}>
                  <PackagesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/check-ins"
              element={
                <ProtectedRoute allowedRoles={["Admin", "PT"]}>
                  <CheckInsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin-stats"
              element={
                <ProtectedRoute allowedRoles={["Admin"]}>
                  <AdminStatsPage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
