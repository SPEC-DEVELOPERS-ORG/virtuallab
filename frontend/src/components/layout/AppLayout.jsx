import { useState } from "react";
import { Outlet } from "react-router-dom";
import { ExperimentsProvider } from "../../context/ExperimentsContext.jsx";
import { StudentProgressProvider } from "../../context/StudentProgressContext.jsx";
import Sidebar from "./Sidebar.jsx";
import TopNavbar from "./TopNavbar.jsx";

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className={`app-shell ${collapsed ? "shell-collapsed" : ""}`}>
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onNavigate={() => setMobileOpen(false)}
      />
      <div className="main-column">
        <TopNavbar
          onToggleSidebar={() => {
            if (window.matchMedia("(max-width: 760px)").matches)
              setMobileOpen((open) => !open);
            else setCollapsed((value) => !value);
          }}
        />
        <main className="main-content">
          <ExperimentsProvider>
            <StudentProgressProvider>
              <Outlet />
            </StudentProgressProvider>
          </ExperimentsProvider>
        </main>
      </div>
    </div>
  );
}
