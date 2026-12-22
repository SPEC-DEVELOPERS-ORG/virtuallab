import { Fragment, useState } from "react";
import Button from "../../components/common/Button.jsx";
import Icon from "../../components/common/Icon.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";

function normalizeStatusBadgeKey(status) {
  if (status === "in_progress") return "in-progress";
  if (status === "not_started") return "not-started";
  return status || "not-started";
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

function formatScore(score) {
  if (typeof score !== "number" || Number.isNaN(score)) {
    return "—";
  }
  return `${score}%`;
}

function MistakeDetails({ mistakes }) {
  return (
    <div className="teacher-mistake-drawer">
      <div className="teacher-mistake-drawer-title">
        Logged mistakes ({mistakes.length})
      </div>
      <ul className="teacher-mistake-list">
        {mistakes.map((mistake, index) => (
          <li key={`${mistake.code}-${mistake.stepNumber}-${index}`} className="teacher-mistake-item">
            <span className="teacher-code-tag">Step {mistake.stepNumber}</span>
            <span className="teacher-code-tag">{mistake.code}</span>
            <span className="teacher-mistake-msg">{mistake.message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function TeacherStudentTable({
  rows = [],
  loading = false,
  hasActiveFilters = false,
  onResetFilters,
}) {
  const [expandedRowId, setExpandedRowId] = useState(null);

  function toggleRow(rowId) {
    setExpandedRowId((current) => (current === rowId ? null : rowId));
  }

  return (
    <section className="dashboard-section" aria-label="Student progress records">
      <div className="section-heading">
        <div>
          <span className="eyebrow">STUDENT PROGRESS</span>
          <h2>Lab completion &amp; performance</h2>
        </div>
      </div>

      <div className="teacher-panel">
        {loading ? (
          <div className="teacher-table-skeleton" aria-busy="true">
            {[0, 1, 2, 3].map((rowIndex) => (
              <div className="teacher-table-skeleton-row" key={rowIndex}>
                {[0, 1, 2, 3, 4, 5, 6, 7].map((cellIndex) => (
                  <span
                    key={cellIndex}
                    className="teacher-skeleton-block teacher-table-skeleton-cell"
                  />
                ))}
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="empty-state teacher-inline-empty">
            <span className="empty-icon">
              <Icon name="user" size={22} />
            </span>
            <h2>No student progress records</h2>
            <p>
              {hasActiveFilters
                ? "Try clearing your search or changing the active status and experiment filters."
                : "No student progress records were returned yet."}
            </p>
            {hasActiveFilters && onResetFilters && (
              <Button type="button" variant="secondary" onClick={onResetFilters}>
                Reset filters
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="teacher-table-scroll">
              <table className="teacher-table">
                <thead>
                  <tr>
                    <th scope="col">Student</th>
                    <th scope="col">Grade</th>
                    <th scope="col">Experiment</th>
                    <th scope="col">Status</th>
                    <th scope="col">Score</th>
                    <th scope="col">Time spent</th>
                    <th scope="col">Mistakes</th>
                    <th scope="col">Last activity</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const mistakeCount =
                      typeof row.mistakeCount === "number" ? row.mistakeCount : 0;
                    const hasMistakeLogs =
                      Array.isArray(row.mistakes) && row.mistakes.length > 0;
                    const isExpanded = expandedRowId === row.id;

                    return (
                      <Fragment key={row.id}>
                        <tr>
                          <td>
                            <div className="teacher-student-cell">
                              <strong>{row.studentName || "—"}</strong>
                              {row.studentEmail && <span>{row.studentEmail}</span>}
                            </div>
                          </td>
                          <td>{row.gradeLevel || "—"}</td>
                          <td>
                            <div className="teacher-student-cell">
                              <strong>{row.experimentTitle || "—"}</strong>
                              {typeof row.totalSteps === "number" && row.totalSteps > 0 && (
                                <span>
                                  {row.completedStepsCount}/{row.totalSteps} steps
                                </span>
                              )}
                            </div>
                          </td>
                          <td>
                            <StatusBadge status={normalizeStatusBadgeKey(row.status)} />
                          </td>
                          <td>
                            <div className="teacher-student-cell">
                              <strong className="teacher-metric-strong">
                                {formatScore(row.totalScore)}
                              </strong>
                              {(typeof row.labScore === "number" ||
                                typeof row.quizScore === "number") && (
                                <span>
                                  Lab {formatScore(row.labScore)} · Quiz{" "}
                                  {formatScore(row.quizScore)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td>{formatDuration(row.timeSpentSeconds)}</td>
                          <td>
                            {hasMistakeLogs ? (
                              <button
                                type="button"
                                className={`teacher-mistake-pill teacher-mistake-pill-btn ${
                                  mistakeCount > 0 ? "teacher-mistake-pill-warn" : ""
                                }`}
                                aria-expanded={isExpanded}
                                onClick={() => toggleRow(row.id)}
                              >
                                {mistakeCount}
                                <Icon name="chevron" size={12} />
                              </button>
                            ) : (
                              <span
                                className={`teacher-mistake-pill ${
                                  mistakeCount > 0 ? "teacher-mistake-pill-warn" : ""
                                }`}
                              >
                                {mistakeCount}
                              </span>
                            )}
                          </td>
                          <td>{row.lastActivityLabel || "—"}</td>
                        </tr>
                        {isExpanded && hasMistakeLogs && (
                          <tr className="teacher-mistake-detail-row">
                            <td colSpan={8}>
                              <MistakeDetails mistakes={row.mistakes} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="teacher-mobile-cards">
              {rows.map((row) => {
                const mistakeCount =
                  typeof row.mistakeCount === "number" ? row.mistakeCount : 0;
                const hasMistakeLogs =
                  Array.isArray(row.mistakes) && row.mistakes.length > 0;
                const isExpanded = expandedRowId === row.id;

                return (
                  <article className="teacher-mobile-card" key={row.id}>
                    <div className="teacher-mobile-card-head">
                      <div className="teacher-student-cell">
                        <strong>{row.studentName || "—"}</strong>
                        <span>
                          {row.gradeLevel || "—"} • {row.experimentTitle || "—"}
                        </span>
                      </div>
                      <StatusBadge status={normalizeStatusBadgeKey(row.status)} />
                    </div>
                    <div className="teacher-mobile-card-grid">
                      <div className="teacher-mobile-metric">
                        <span>Score</span>
                        <strong>{formatScore(row.totalScore)}</strong>
                      </div>
                      <div className="teacher-mobile-metric">
                        <span>Time spent</span>
                        <strong>{formatDuration(row.timeSpentSeconds)}</strong>
                      </div>
                      <div className="teacher-mobile-metric">
                        <span>Mistakes</span>
                        <strong>{mistakeCount}</strong>
                      </div>
                      <div className="teacher-mobile-metric">
                        <span>Last activity</span>
                        <strong>{row.lastActivityLabel || "—"}</strong>
                      </div>
                    </div>
                    {hasMistakeLogs && (
                      <div>
                        <button
                          type="button"
                          className="text-link"
                          aria-expanded={isExpanded}
                          onClick={() => toggleRow(row.id)}
                        >
                          {isExpanded ? "Hide mistake details" : `View ${mistakeCount} mistake(s)`}
                        </button>
                        {isExpanded && <MistakeDetails mistakes={row.mistakes} />}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
