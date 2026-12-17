import { Link } from "react-router-dom";
import Icon from "../../components/common/Icon.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import {
  mockExperiments,
  mockRecentActivity,
} from "../../data/mockExperiments.js";

export default function RecentActivity() {
  return (
    <section className="dashboard-section activity-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span>
          <h2>Recent activity</h2>
        </div>
        <Link to="/experiments" className="text-link">
          View all <Icon name="arrow" size={16} />
        </Link>
      </div>
      <div className="activity-list">
        {mockRecentActivity.map((activity, index) => {
          const experiment = mockExperiments.find(
            (item) => item.id === activity.experimentId,
          );
          return (
            <article
              className="activity-row"
              key={`${activity.experimentId}-${activity.date}`}
            >
              <span className={`activity-icon activity-tone-${index}`}>
                <Icon
                  name={activity.status === "completed" ? "check" : "flask"}
                  size={18}
                />
              </span>
              <div className="activity-main">
                <strong>{experiment.title}</strong>
                <span>{activity.detail}</span>
              </div>
              <span className="activity-date">{activity.date}</span>
              <StatusBadge status={activity.status} />
            </article>
          );
        })}
      </div>
    </section>
  );
}
