import LoadingSpinner from "../components/common/LoadingSpinner.jsx";
import PageHeader from "../components/layout/PageHeader.jsx";
import { useExperiments } from "../context/useExperiments.js";
import { useStudentProgress } from "../context/useStudentProgress.js";
import ExperimentCatalog from "../features/experiments/ExperimentCatalog.jsx";

export default function ExperimentsPage() {
  const { experiments, loading, error, retry } = useExperiments();
  const {
    progressForExperiment,
    loading: progressLoading,
    error: progressError,
    retry: retryProgress,
  } = useStudentProgress();

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="THE VIRTUAL LAB"
        title="Explore experiments"
        description="Build understanding through hands-on science. Choose a lab and start exploring."
      />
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
      ) : (
        <>
          {progressError && (
            <div className="empty-state" role="alert">
              <h2>Progress is unavailable</h2>
              <p>{progressError}</p>
              <button
                className="text-link"
                type="button"
                onClick={retryProgress}
              >
                Retry progress
              </button>
            </div>
          )}
          <ExperimentCatalog
            experiments={experiments}
            getProgress={progressForExperiment}
            progressLoading={progressLoading}
          />
        </>
      )}
    </div>
  );
}
