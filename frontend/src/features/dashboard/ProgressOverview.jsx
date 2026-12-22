import StatCard from "../../components/common/StatCard.jsx";

function countStatus(progressRecords, status) {
  if (!Array.isArray(progressRecords)) return "—";

  return progressRecords.filter((record) => record.status === status).length
    .toString()
    .padStart(2, "0");
}

export default function ProgressOverview({
  experiments = [],
  progressRecords,
  loading = false,
  error = "",
}) {
  const progressAvailable = Array.isArray(progressRecords);
  const progressLabel = loading
    ? "Loading progress"
    : error
      ? "Progress unavailable"
      : progressAvailable
        ? "Synced progress"
        : "Progress not loaded";
  return (
    <section className="dashboard-section progress-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">YOUR LEARNING</span>
          <h2>Progress overview</h2>
        </div>
        <span className="mock-note">
          {progressLabel}
        </span>
      </div>
      <div className="stats-grid">
        <StatCard
          title="Total experiments"
          value={experiments.length.toString().padStart(2, "0")}
          icon="flask"
          tone="blue"
          note="In your learning path"
        />
        <StatCard
          title="Completed"
          value={countStatus(progressRecords, "completed")}
          icon="check"
          tone="green"
          note={
            progressAvailable ? "Great work so far" : "Awaiting progress data"
          }
        />
        <StatCard
          title="In progress"
          value={countStatus(progressRecords, "in_progress")}
          icon="clock"
          tone="amber"
          note={
            progressAvailable ? "Pick up where you left off" : "Awaiting progress data"
          }
        />
        <StatCard
          title="Not started"
          value={countStatus(progressRecords, "not_started")}
          icon="book"
          tone="slate"
          note="Ready when you are"
        />
      </div>
    </section>
  );
}
