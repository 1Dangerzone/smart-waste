/** Routes. Each role only reaches its own section; others are sent home. */
import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { ClipboardList, Home, LayoutDashboard, Plus, Users } from "lucide-react";
import { AppShell } from "./components/layout/AppShell";
import { homeFor, useAuth } from "./features/auth/AuthContext";
import { LoginPage, SignupPage } from "./pages/AuthPages";
import { NewRequestPage, RequestDetailPage, ResidentHome } from "./pages/resident/ResidentPages";
import { AdminDashboard, AdminRequests, AdminUsers } from "./pages/admin/AdminPages";
import type { Role } from "./lib/types";

function Guard({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user)} replace />;
  return <>{children}</>;
}

const ic = "h-[18px] w-[18px]";

export default function App() {
  const portalMode = import.meta.env.VITE_PORTAL_MODE || "combined";

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      {portalMode !== "admin" && <Route path="/signup" element={<SignupPage />} />}
      {portalMode !== "admin" && <Route path="/app" element={
        <Guard roles={["resident", "collector"]}>
          <AppShell
            nav={[{ to: "/app", label: "My pickups", icon: <Home className={ic} />, end: true },
              { to: "/app/new", label: "Request pickup", icon: <Plus className={ic} /> }]}
            titles={{ "/app": "My pickups", "/app/new": "New request", "/app/requests": "Request details" }} />
        </Guard>}>
        <Route index element={<ResidentHome />} />
        <Route path="new" element={<NewRequestPage />} />
        <Route path="requests/:id" element={<RequestDetailPage />} />
      </Route>}
      {portalMode !== "user" && <Route path="/admin" element={
        <Guard roles={["admin"]}>
          <AppShell
            nav={[{ to: "/admin", label: "Dashboard", icon: <LayoutDashboard className={ic} />, end: true },
              { to: "/admin/requests", label: "Requests", icon: <ClipboardList className={ic} /> },
              { to: "/admin/users", label: "People", icon: <Users className={ic} /> }]}
            titles={{ "/admin": "Dashboard", "/admin/requests": "Pickup requests", "/admin/users": "People" }} />
        </Guard>}>
        <Route index element={<AdminDashboard />} />
        <Route path="requests" element={<AdminRequests />} />
        <Route path="users" element={<AdminUsers />} />
      </Route>}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
