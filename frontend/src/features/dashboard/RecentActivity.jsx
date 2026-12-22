import { Link } from "react-router-dom";
import Icon from "../../components/common/Icon.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";

function formatUpdatedAt(value) {
  if (!value) return "Update time unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Update time unavailable"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

export default function RecentActivity({
  experiments = [],
  progressRecords,
  loading = false,
  error = "",
}) {
  const activities = Array.isArray(progressRecords)
    ? [...progressRecords]
        .sort(
          (left, right) =>
            new Date(right.updatedAt || 0) - new Date(left.updatedAt || 0),
        )
        .slice(0, 3)
    : [];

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
      {loading ? (
        <p className="empty-state" role="status">Loading recent progress…</p>
      ) : error ? (
        <p className="empty-state" role="alert">Recent progress could not be loaded.</p>
      ) : activities.length ? (
        <div className="activity-list">
          {activities.map((activity, index) => {
            const experimentRef = activity.experimentId ?? activity.experiment;
            const slug =
              typeof experimentRef === "object" ? experimentRef?.slug : null;
            const experiment = experiments.find((item) => item.slug === slug);
            const title = experiment?.title ||
              (typeof experimentRef === "object" ? experimentRef?.title : null) ||
              "Experiment";
            const completedCount = Array.isArray(activity.completedSteps)
              ? activity.completedSteps.length
              : null;
            const detail = activity.status === "completed"
              ? `Completed · ${activity.totalScore ?? "Score not available"} score`
              : `Current step ${activity.currentStep ?? "not available"}${completedCount === null ? "" : ` · ${completedCount} completed`}`;

            return (
            <article
              className="activity-row"
              key={activity._id || `${slug || title}-${index}`}
            >
              <span className={`activity-icon activity-tone-${index}`}>
                <Icon
                  name={activity.status === "completed" ? "check" : "flask"}
                  size={18}
                />
              </span>
              <div className="activity-main">
                <strong>{title}</strong>
                <span>{detail}</span>
              </div>
              <span className="activity-date">
                {formatUpdatedAt(activity.updatedAt)}
              </span>
              <StatusBadge status={activity.status || "not-started"} />
            </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <h3>No saved activity yet</h3>
          <p>Your experiments will appear here after progress is recorded.</p>
        </div>
      )}
    </section>
  );
}
