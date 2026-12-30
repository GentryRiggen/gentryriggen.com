import type { Metadata } from "next";
import AdminGate from "@/components/admin/AdminGate";
import Dashboard from "@/components/admin/Dashboard";

export const metadata: Metadata = {
  title: "Admin | Gentry Riggen",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <AdminGate title="Admin">
      <Dashboard />
    </AdminGate>
  );
}
