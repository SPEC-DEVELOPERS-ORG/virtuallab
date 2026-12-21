import Button from "../../components/common/Button.jsx";
import Icon from "../../components/common/Icon.jsx";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "completed", label: "Completed" },
  { value: "in_progress", label: "In progress" },
  { value: "not_started", label: "Not started" },
];

const SORT_OPTIONS = [
  { value: "fullName", label: "Sort: Student name" },
  { value: "averageScore", label: "Sort: Average score" },
  { value: "totalTimeSpentSeconds", label: "Sort: Time spent" },
  { value: "completedCount", label: "Sort: Completed labs" },
];

export default function TeacherReportToolbar({
  filters,
  experimentOptions = [],
  totalCount = 0,
  hasActiveFilters = false,
  disabled = false,
  onFilterChange,
  onResetFilters,
}) {
  return (
    <section className="teacher-toolbar" aria-label="Filter and sort student reports">
      <div className="teacher-toolbar-top">
        <label className="catalog-search">
          <Icon name="search" size={18} />
          <span className="sr-only">Search students</span>
          <input
            type="search"
            value={filters.search}
            disabled={disabled}
            onChange={(event) => onFilterChange("search", event.target.value)}
            placeholder="Search by student name or email…"
          />
        </label>

        <div className="teacher-select-wrap">
          <label className="sr-only" htmlFor="teacher-experiment-filter">
            Filter by experiment
          </label>
          <select
            id="teacher-experiment-filter"
            className="teacher-select"
            value={filters.experiment}
            disabled={disabled}
            onChange={(event) => onFilterChange("experiment", event.target.value)}
          >
            <option value="all">All experiments</option>
            {experimentOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="teacher-select-wrap">
          <label className="sr-only" htmlFor="teacher-sort-by">
            Sort reports
          </label>
          <select
            id="teacher-sort-by"
            className="teacher-select"
            value={filters.sortBy}
            disabled={disabled}
            onChange={(event) => onFilterChange("sortBy", event.target.value)}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <Button
          type="button"
          variant="secondary"
          className="teacher-sort-order-btn"
          disabled={disabled}
          onClick={() =>
            onFilterChange("sortOrder", filters.sortOrder === "asc" ? "desc" : "asc")
          }
          aria-label={`Sort direction: ${
            filters.sortOrder === "asc" ? "Ascending" : "Descending"
          }`}
        >
          <Icon name="filter" size={15} />
          {filters.sortOrder === "asc" ? "Asc" : "Desc"}
        </Button>
      </div>

      <div className="teacher-toolbar-bottom">
        <div className="filter-tabs" role="group" aria-label="Filter by completion status">
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={disabled}
              className={`filter-tab ${
                filters.status === option.value ? "filter-tab-active" : ""
              }`}
              aria-pressed={filters.status === option.value}
              onClick={() => onFilterChange("status", option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="teacher-result-meta">
          <span>
            {totalCount} {totalCount === 1 ? "record" : "records"}
          </span>
          {hasActiveFilters && onResetFilters && (
            <button type="button" className="text-link" onClick={onResetFilters}>
              Clear filters
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
