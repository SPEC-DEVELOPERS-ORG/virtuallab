import Button from "../../components/common/Button.jsx";
import Icon from "../../components/common/Icon.jsx";
import PageHeader from "../../components/layout/PageHeader.jsx";
import { useAuth } from "../../context/useAuth.js";
import TeacherExperimentReports from "./TeacherExperimentReports.jsx";
import TeacherReportToolbar from "./TeacherReportToolbar.jsx";
import TeacherStateBanner from "./TeacherStateBanner.jsx";
import TeacherStudentTable from "./TeacherStudentTable.jsx";
import TeacherSummaryCards from "./TeacherSummaryCards.jsx";
import { useTeacherReports } from "./useTeacherReports.js";
import "./TeacherDashboard.css";

/**
 * Teacher Dashboard & Reports page (FE4-1).
 *
 * Ready for route integration by Bekam inside AppLayout.jsx / App.jsx.
 * Consumes `GET /api/v1/reports/students` via `src/api/axios.js`, while keeping
 * response data mapping deferred until the backend payload contract is finalized.
 */
export default function TeacherDashboardPage({ previewState = null }) {
  const { user } = useAuth();
  const isRoleBlocked = Boolean(user?.role && user.role !== "teacher");

  const {
    viewStatus,
    loading,
    error,
    lastUpdatedAt,
    summaryMetrics,
    studentRows,
    experimentReports,
    experimentOptions,
    filters,
    hasActiveFilters,
    updateFilter,
    resetFilters,
    refetch,
  } = useTeacherReports({
    enabled: !isRoleBlocked,
    previewState,
  });

  const teacherName = user?.fullName || user?.name || "Teacher";
  const formattedUpdatedTime = lastUpdatedAt
    ? lastUpdatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className="page-stack teacher-dashboard">
      <PageHeader
        eyebrow="TEACHER WORKSPACE"
        title="Class progress & lab reports"
        description={`Monitor student experiment completion, lab and quiz scores, time spent, and safety mistakes across VirtualLab${user ? ` — signed in as ${teacherName}` : ""}.`}
        action={
          <div className="teacher-header-meta">
            <span className="teacher-role-pill">
              <Icon name="user" size={14} />
              Teacher view
            </span>
            {formattedUpdatedTime && (
              <span className="teacher-updated-note">
                Updated {formattedUpdatedTime}
              </span>
            )}
            <Button
              type="button"
              variant="secondary"
              disabled={loading || viewStatus === "unauthorized"}
              onClick={refetch}
            >
              {loading ? "Refreshing…" : "Refresh reports"}
            </Button>
          </div>
        }
      />

      <TeacherStateBanner
        viewStatus={viewStatus}
        error={error}
        onRetry={refetch}
        onClearFilters={resetFilters}
        hasActiveFilters={hasActiveFilters}
      />

      <TeacherSummaryCards summary={summaryMetrics} loading={loading} />

      <TeacherReportToolbar
        filters={filters}
        experimentOptions={experimentOptions}
        totalCount={studentRows.length}
        hasActiveFilters={hasActiveFilters}
        disabled={loading || viewStatus === "unauthorized"}
        onFilterChange={updateFilter}
        onResetFilters={resetFilters}
      />

      <TeacherStudentTable
        rows={studentRows}
        loading={loading}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
      />

      <TeacherExperimentReports reports={experimentReports} loading={loading} />
    </div>
  );
}
