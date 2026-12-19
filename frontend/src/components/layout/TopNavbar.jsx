import { Link, useLocation } from "react-router-dom";
import Icon from "../common/Icon.jsx";

const pageTitles = { "/dashboard": "Dashboard", "/experiments": "Experiments" };

export default function TopNavbar({ onToggleSidebar }) {
  const { pathname } = useLocation();
  const title = pageTitles[pathname] || "Learning space";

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
        <button className="profile-chip" aria-label="Student profile">
          <span className="avatar">AB</span>
          <span className="profile-name">
            <strong>Abebe Bekele</strong>
            <small>Grade 10 student</small>
          </span>
          <Icon name="chevron" size={15} />
        </button>
      </div>
    </header>
  );
}
