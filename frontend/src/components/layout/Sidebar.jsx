import { NavLink } from "react-router-dom";
import Icon from "../common/Icon.jsx";
import { useAuth } from "../../context/useAuth.js";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { to: "/experiments", label: "Experiments", icon: "flask" },
  { to: "/dashboard", label: "My Progress", icon: "chart" },
  { to: "/dashboard", label: "Profile", icon: "user" },
  { to: "/dashboard", label: "Settings", icon: "settings" },
  { to: "/teacher-dashboard", label: "Teacher Dashboard", icon: "chart" },
];

export default function Sidebar({ collapsed, mobileOpen, onNavigate }) {
  const { user } = useAuth();
  const visibleLinks =
    user?.role === "teacher"
      ? links.filter(
          ({ label }) =>
            label === "Experiments" || label === "Teacher Dashboard",
        )
      : links.filter(({ label }) => label !== "Teacher Dashboard");

  return (
    <>
      {mobileOpen && (
        <button
          className="drawer-scrim"
          aria-label="Close navigation"
          onClick={onNavigate}
        />
      )}
      <aside
        className={`sidebar ${collapsed ? "sidebar-collapsed" : ""} ${mobileOpen ? "sidebar-mobile-open" : ""}`}
      >
        <div className="sidebar-label">LEARNING SPACE</div>
        <nav aria-label="Main navigation" className="sidebar-nav">
          {visibleLinks.map(({ to, label, icon }, index) => (
            <NavLink
              key={label}
              to={to}
              end={index === 0 || to === "/teacher-dashboard"}
              onClick={onNavigate}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `nav-link ${isActive && index < 2 ? "nav-link-active" : ""}`
              }
            >
              <Icon name={icon} />
              <span className="nav-label">{label}</span>
              {label === "Experiments" && !collapsed && (
                <span className="nav-count">03</span>
              )}
            </NavLink>
          ))}
        </nav>
        {!collapsed && (
          <div className="sidebar-note">
            <div className="note-icon">
              <Icon name="bolt" size={17} />
            </div>
            <strong>Keep exploring</strong>
            <p>Every experiment brings a new discovery.</p>
          </div>
        )}
        <div className="sidebar-bottom">
          <span className="online-dot" />
          <span className="nav-label">Lab space ready</span>
        </div>
      </aside>
    </>
  );
}
