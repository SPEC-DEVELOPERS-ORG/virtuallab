export default function ExperimentFilters({ value, onChange, categories }) {
  const filters = [
    { value: "all", label: "All categories" },
    ...categories.map((category) => ({
      value: category,
      label: category.replace(/\b\w/g, (letter) => letter.toUpperCase()),
    })),
  ];

  return (
    <div
      className="filter-tabs"
      role="group"
      aria-label="Filter by experiment category"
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
