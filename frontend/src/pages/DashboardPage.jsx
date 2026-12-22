import { Link } from "react-router-dom";
import LoadingSpinner from "../components/common/LoadingSpinner.jsx";
import PageHeader from "../components/layout/PageHeader.jsx";
import { useExperiments } from "../context/useExperiments.js";
import ExperimentCard from "../features/dashboard/ExperimentCard.jsx";
import ProgressOverview from "../features/dashboard/ProgressOverview.jsx";
import RecentActivity from "../features/dashboard/RecentActivity.jsx";
import WelcomeSection from "../features/dashboard/WelcomeSection.jsx";
import { useStudentProgress } from "../context/useStudentProgress.js";

export default function DashboardPage() {
  const { experiments, loading, error, retry } = useExperiments();
  const {
    records: progressRecords,
    loading: progressLoading,
    error: progressError,
    retry: retryProgress,
    progressForExperiment,
  } = useStudentProgress();
  const overviewRecords = Array.isArray(progressRecords)
    ? experiments.map((experiment) => progressForExperiment(experiment))
    : progressRecords;

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="STUDENT WORKSPACE"
        title="Your science, in motion"
        description="A little progress every day leads to big discoveries."
      />
      <WelcomeSection />
      <ProgressOverview
        experiments={experiments}
        progressRecords={overviewRecords}
        loading={progressLoading}
        error={progressError}
      />
      {progressError && (
        <div className="empty-state" role="alert">
          <h2>Progress is unavailable</h2>
          <p>{progressError}</p>
          <button className="text-link" type="button" onClick={retryProgress}>
            Try again
          </button>
        </div>
      )}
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
        {loading ? (
          <LoadingSpinner label="Loading experiments…" />
        ) : error ? (
          <div className="empty-state" role="alert">
            <h2>Experiments are unavailable</h2>
            <p>{error}</p>
            <button className="text-link" type="button" onClick={retry}>
              Try again
            </button>
          </div>
        ) : experiments.length ? (
          <div className="experiment-grid">
            {experiments.map((experiment) => (
              <ExperimentCard
                key={experiment.slug}
                experiment={experiment}
                progress={progressForExperiment(experiment)}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>No experiments are available yet</h2>
            <p>Check back later for new lab activities.</p>
          </div>
        )}
      </section>
      <RecentActivity
        experiments={experiments}
        progressRecords={progressRecords}
        loading={progressLoading}
        error={progressError}
      />
    </div>
  );
}
