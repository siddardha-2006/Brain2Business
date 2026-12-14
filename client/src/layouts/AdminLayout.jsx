import { Outlet } from "react-router-dom";
import { AdminSidebar } from "../components/admin/AdminSidebar.jsx";
import { SimpleAmbientBackdrop } from "../components/common/SimpleAmbientBackdrop.jsx";

export function AdminLayout() {
  return (
    <div className="arena-shell admin-shell">
      <SimpleAmbientBackdrop variant="admin" />
      <AdminSidebar />
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
