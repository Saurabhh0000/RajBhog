import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import AdminFooter from "../components/AdminFooter";
import "../styles/AdminLayout.css";

export default function DeliveryLayout() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`admin-layout ${expanded ? "expanded" : ""}`}>
      <Sidebar expanded={expanded} setExpanded={setExpanded} />

      <div className="admin-main">
        <Navbar expanded={expanded} setExpanded={setExpanded} />

        <main className="admin-content">
          <Outlet />
        </main>

        <AdminFooter />
      </div>
    </div>
  );
}
