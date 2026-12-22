import { useMemo, useState } from "react";
import Icon from "../../components/common/Icon.jsx";
import ExperimentCard from "../dashboard/ExperimentCard.jsx";
import ExperimentFilters from "./ExperimentFilters.jsx";
import ExperimentSearch from "./ExperimentSearch.jsx";

export default function ExperimentCatalog({
  experiments,
  getProgress,
  progressLoading = false,
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const categories = useMemo(
    () =>
      [
        ...new Set(
          experiments.map((experiment) => experiment.category).filter(Boolean),
        ),
      ].sort(),
    [experiments],
  );
  const visibleExperiments = useMemo(
    () =>
      experiments.filter((experiment) => {
        const objectives = Array.isArray(experiment.objectives)
          ? experiment.objectives.join(" ")
          : "";
        const text =
          `${experiment.title} ${experiment.category} ${experiment.description} ${experiment.difficulty} ${objectives}`.toLowerCase();
        return (
          text.includes(query.trim().toLowerCase()) &&
          (category === "all" || experiment.category === category)
        );
      }),
    [experiments, query, category],
  );

  return (
    <section className="catalog-section">
      <div className="catalog-toolbar">
        <ExperimentSearch value={query} onChange={setQuery} />
        <ExperimentFilters
          value={category}
          onChange={setCategory}
          categories={categories}
        />
      </div>
      <div className="catalog-result-line">
        <span>
          {visibleExperiments.length}{" "}
          {visibleExperiments.length === 1 ? "experiment" : "experiments"}
        </span>
        <span>
          <Icon name="filter" size={15} />
          {category === "all" ? "All categories" : category}
        </span>
      </div>
      {experiments.length === 0 ? (
        <div className="empty-state">
          <h2>No experiments are available yet</h2>
          <p>Check back later for new lab activities.</p>
        </div>
      ) : visibleExperiments.length ? (
        <div className="experiment-grid">
          {visibleExperiments.map((experiment) => (
            <ExperimentCard
              key={experiment.slug || experiment._id}
              experiment={experiment}
              progress={getProgress?.(experiment) || null}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-icon">
            <Icon name="search" size={23} />
          </span>
          <h2>No experiments found</h2>
          <p>Try a different search or select another status filter.</p>
          <button
            className="text-link"
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
          >
            Clear search and filters
          </button>
        </div>
      )}
      {progressLoading && (
        <p className="catalog-result-line" role="status">
          Checking your saved progress…
        </p>
      )}
    </section>
  );
}
