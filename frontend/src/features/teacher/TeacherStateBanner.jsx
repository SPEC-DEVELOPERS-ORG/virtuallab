import Button from "../../components/common/Button.jsx";
import Icon from "../../components/common/Icon.jsx";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";

export default function TeacherStateBanner({
  viewStatus,
  error,
  onRetry,
  onClearFilters,
  hasActiveFilters,
}) {
  if (viewStatus === "loading") {
    return (
      <div className="teacher-banner teacher-banner-info" role="status" aria-live="polite">
        <div className="teacher-banner-body">
          <LoadingSpinner label="Loading student progress and experiment reports…" />
        </div>
      </div>
    );
  }

  if (viewStatus === "unauthorized") {
    return (
      <section
        className="teacher-banner teacher-banner-unauthorized"
        role="alert"
        aria-live="assertive"
      >
        <div className="teacher-banner-body">
          <span className="teacher-banner-icon">
            <Icon name="user" size={18} />
          </span>
          <div className="teacher-banner-copy">
            <div className="teacher-banner-title-row">
              <h2>Teacher access required</h2>
              {error?.code && <span className="teacher-code-tag">{error.code}</span>}
            </div>
            <p>
              {error?.message ||
                "Only authenticated teacher accounts can access class-wide student reports."}
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (viewStatus === "error") {
    return (
      <section className="teacher-banner teacher-banner-error" role="alert" aria-live="assertive">
        <div className="teacher-banner-body">
          <span className="teacher-banner-icon">
            <Icon name="bolt" size={18} />
          </span>
          <div className="teacher-banner-copy">
            <div className="teacher-banner-title-row">
              <h2>Unable to load student reports</h2>
              {error?.status && (
                <span className="teacher-code-tag">HTTP {error.status}</span>
              )}
              {error?.code && <span className="teacher-code-tag">{error.code}</span>}
            </div>
            <p>
              {error?.message ||
                "An unexpected error occurred while fetching GET /api/v1/reports/students."}
            </p>
          </div>
        </div>
        {onRetry && (
          <div className="teacher-banner-actions">
            <Button type="button" variant="secondary" onClick={onRetry}>
              Retry
            </Button>
          </div>
        )}
      </section>
    );
  }

  if (viewStatus === "empty") {
    return (
      <section className="teacher-banner teacher-banner-info" role="status">
        <div className="teacher-banner-body">
          <span className="teacher-banner-icon">
            <Icon name="chart" size={18} />
          </span>
          <div className="teacher-banner-copy">
            <div className="teacher-banner-title-row">
              <h2>No student report data yet</h2>
            </div>
            <p>
              {hasActiveFilters
                ? "No student records match the active search or filter criteria."
                : "Student progress records and experiment reports will populate here once GET /api/v1/reports/students returns data."}
            </p>
          </div>
        </div>
        <div className="teacher-banner-actions">
          {hasActiveFilters && onClearFilters && (
            <Button type="button" variant="secondary" onClick={onClearFilters}>
              Clear filters
            </Button>
          )}
          {onRetry && (
            <Button type="button" variant="secondary" onClick={onRetry}>
              Refresh
            </Button>
          )}
        </div>
      </section>
    );
  }

  return null;
}
