import { Link } from "react-router-dom";
import PageHeader from "../components/layout/PageHeader.jsx";
import { mockExperiments } from "../data/mockExperiments.js";
import ExperimentCard from "../features/dashboard/ExperimentCard.jsx";
import ProgressOverview from "../features/dashboard/ProgressOverview.jsx";
import RecentActivity from "../features/dashboard/RecentActivity.jsx";
import WelcomeSection from "../features/dashboard/WelcomeSection.jsx";

export default function DashboardPage() {
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="STUDENT WORKSPACE"
        title="Your science, in motion"
        description="A little progress every day leads to big discoveries."
      />
      <WelcomeSection />
      <ProgressOverview />
      <section className="dashboard-section featured-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">HANDS-ON LEARNING</span>
            <h2>Your experiments</h2>
          </div>
          <Link to="/experiments" className="text-link">
            Explore all <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="experiment-grid">
          {mockExperiments.map((experiment) => (
            <ExperimentCard key={experiment.id} experiment={experiment} />
          ))}
        </div>
      </section>
      <RecentActivity />
      <p className="data-disclaimer">
        Progress shown is sample data for preview and does not represent real
        student records.
      </p>
    </div>
  );
}
