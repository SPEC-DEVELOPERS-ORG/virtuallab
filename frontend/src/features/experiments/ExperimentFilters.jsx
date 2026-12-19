const filters = [
  { value: "all", label: "All experiments" },
  { value: "in-progress", label: "In progress" },
  { value: "not-started", label: "Not started" },
  { value: "completed", label: "Completed" },
];

export default function ExperimentFilters({ value, onChange }) {
  return (
    <div
      className="filter-tabs"
      role="group"
      aria-label="Filter by experiment status"
    >
      {filters.map((filter) => (
        <button
          key={filter.value}
          type="button"
          className={`filter-tab ${value === filter.value ? "filter-tab-active" : ""}`}
          aria-pressed={value === filter.value}
          onClick={() => onChange(filter.value)}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}
