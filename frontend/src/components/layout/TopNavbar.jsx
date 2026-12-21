import { Link, useLocation, useNavigate } from "react-router-dom";
import Icon from "../common/Icon.jsx";
import { useAuth } from "../../context/useAuth.js";

const pageTitles = { "/dashboard": "Dashboard", "/experiments": "Experiments" };

export default function TopNavbar({ onToggleSidebar }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const title = pageTitles[pathname] || "Learning space";
  const initials = user?.fullName
    ?.split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const accountLabel =
    user?.role === "teacher" ? "Teacher" : user?.gradeLevel || "Student";

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="icon-button menu-button"
          aria-label="Toggle navigation"
          onClick={onToggleSidebar}
        >
          <Icon name="menu" />
        </button>
        <div className="topbar-crumb">
          <Link to="/dashboard" className="topbar-brand">
            <span className="brand-mini">
              <Icon name="flask" size={15} />
            </span>
            <strong>
              Virtual<span>Lab</span>
            </strong>
          </Link>
          <Icon name="chevron" size={15} />
          <strong>{title}</strong>
        </div>
      </div>
      <div className="topbar-actions">
        <button
          className="icon-button notification-button"
          aria-label="Notifications"
        >
          <Icon name="bell" />
          <i />
        </button>
        <div className="topbar-divider" />
        <div className="profile-chip">
          <span className="avatar">{initials || "VL"}</span>
          <span className="profile-name">
            <strong>{user?.fullName || "VirtualLab user"}</strong>
            <small>{accountLabel}</small>
          </span>
        </div>
        <button
          className="icon-button"
          type="button"
          aria-label="Sign out"
          title="Sign out"
          onClick={() => {
            logout();
            navigate("/login", { replace: true });
          }}
        >
          <Icon name="logout" />
        </button>
      </div>
    </header>
  );
}
