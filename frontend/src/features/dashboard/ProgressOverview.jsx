import StatCard from "../../components/common/StatCard.jsx";
import { mockExperiments } from "../../data/mockExperiments.js";

export default function ProgressOverview() {
  const completed = mockExperiments.filter(
    (item) => item.status === "completed",
  ).length;
  const inProgress = mockExperiments.filter(
    (item) => item.status === "in-progress",
  ).length;
  const notStarted = mockExperiments.filter(
    (item) => item.status === "not-started",
  ).length;
  return (
    <section className="dashboard-section progress-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">YOUR LEARNING</span>
          <h2>Progress overview</h2>
        </div>
        <span className="mock-note">Sample progress</span>
      </div>
      <div className="stats-grid">
        <StatCard
          title="Total experiments"
          value={mockExperiments.length.toString().padStart(2, "0")}
          icon="flask"
          tone="blue"
          note="In your learning path"
        />
        <StatCard
          title="Completed"
          value={completed.toString().padStart(2, "0")}
          icon="check"
          tone="green"
          note="Great work so far"
        />
        <StatCard
          title="In progress"
          value={inProgress.toString().padStart(2, "0")}
          icon="clock"
          tone="amber"
          note="Pick up where you left off"
        />
        <StatCard
          title="Not started"
          value={notStarted.toString().padStart(2, "0")}
          icon="book"
          tone="slate"
          note="Ready when you are"
        />
      </div>
    </section>
  );
}
