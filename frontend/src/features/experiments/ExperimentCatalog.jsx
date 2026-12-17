import { useMemo, useState } from "react";
import Icon from "../../components/common/Icon.jsx";
import ExperimentCard from "../dashboard/ExperimentCard.jsx";
import ExperimentFilters from "./ExperimentFilters.jsx";
import ExperimentSearch from "./ExperimentSearch.jsx";

export default function ExperimentCatalog({ experiments }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const visibleExperiments = useMemo(
    () =>
      experiments.filter((experiment) => {
        const text =
          `${experiment.title} ${experiment.subject} ${experiment.description} ${experiment.gradeLevel}`.toLowerCase();
        return (
          text.includes(query.trim().toLowerCase()) &&
          (status === "all" || experiment.status === status)
        );
      }),
    [experiments, query, status],
  );

  return (
    <section className="catalog-section">
      <div className="catalog-toolbar">
        <ExperimentSearch value={query} onChange={setQuery} />
        <ExperimentFilters value={status} onChange={setStatus} />
      </div>
      <div className="catalog-result-line">
        <span>
          {visibleExperiments.length}{" "}
          {visibleExperiments.length === 1 ? "experiment" : "experiments"}
        </span>
        <span>
          <Icon name="filter" size={15} /> Grade 9–12 learning path
        </span>
      </div>
      {visibleExperiments.length ? (
        <div className="experiment-grid">
          {visibleExperiments.map((experiment) => (
            <ExperimentCard key={experiment.id} experiment={experiment} />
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
              setStatus("all");
            }}
          >
            Clear search and filters
          </button>
        </div>
      )}
    </section>
  );
}
