import Icon from "../../components/common/Icon.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";

function formatNumber(value, suffix = "") {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "—";
  }
  return `${value}${suffix}`;
}

function formatDuration(seconds) {
  if (typeof seconds !== "number" || Number.isNaN(seconds)) {
    return "—";
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs.toString().padStart(2, "0")}s`;
}

export default function TeacherExperimentReports({
  reports = [],
  loading = false,
}) {
  return (
    <section className="dashboard-section" aria-label="Experiment performance reports">
      <div className="section-heading">
        <div>
          <span className="eyebrow">EXPERIMENT REPORTS</span>
          <h2>Performance by virtual lab</h2>
        </div>
      </div>

      {loading ? (
        <div className="teacher-reports-grid" aria-busy="true">
          {[0, 1, 2].map((idx) => (
            <article className="teacher-report-card" key={idx}>
              <div className="teacher-skeleton-copy">
                <span className="teacher-skeleton-block teacher-skeleton-line-sm" />
                <span className="teacher-skeleton-block teacher-skeleton-line-lg" />
                <span className="teacher-skeleton-block teacher-skeleton-line-xs" />
              </div>
              <div className="teacher-report-stats">
                {[0, 1, 2, 3].map((statIdx) => (
                  <div className="teacher-report-stat" key={statIdx}>
                    <span className="teacher-skeleton-block teacher-skeleton-line-sm" />
                    <span className="teacher-skeleton-block teacher-skeleton-line-lg" />
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">
            <Icon name="flask" size={22} />
          </span>
          <h2>No experiment reports available</h2>
          <p>
            Per-experiment completion rates, average scores, time spent, and mistake
            summaries will appear here when experiment records are returned.
          </p>
        </div>
      ) : (
        <div className="teacher-reports-grid">
          {reports.map((report) => {
            const completionRate =
              typeof report.completionRate === "number"
                ? Math.max(0, Math.min(100, report.completionRate))
                : 0;

            return (
              <article className="teacher-report-card" key={report.id}>
                <div className="teacher-report-card-head">
                  <div>
                    <span className="eyebrow">
                      {report.totalSteps ? `${report.totalSteps} GUIDED STEPS` : "PHYSICS LAB"}
                    </span>
                    <h3>{report.title || "—"}</h3>
                  </div>
                  <StatusBadge
                    status={
                      completionRate === 100
                        ? "completed"
                        : completionRate > 0 || (report.inProgressCount ?? 0) > 0
                          ? "in-progress"
                          : "not-started"
                    }
                  />
                </div>

                <div>
                  <div className="progress-meta">
                    <span>Completion rate</span>
                    <strong>{formatNumber(report.completionRate, "%")}</strong>
                  </div>
                  <div className="progress-track">
                    <span style={{ width: `${completionRate}%` }} />
                  </div>
                </div>

                <div className="teacher-report-stats">
                  <div className="teacher-report-stat">
                    <span>Completed</span>
                    <strong>{formatNumber(report.completedCount)}</strong>
                  </div>
                  <div className="teacher-report-stat">
                    <span>Avg. score</span>
                    <strong>{formatNumber(report.averageScore, "%")}</strong>
                  </div>
                  <div className="teacher-report-stat">
                    <span>Avg. time</span>
                    <strong>{formatDuration(report.averageTimeSeconds)}</strong>
                  </div>
                  <div className="teacher-report-stat">
                    <span>Mistakes</span>
                    <strong>{formatNumber(report.totalMistakes)}</strong>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
