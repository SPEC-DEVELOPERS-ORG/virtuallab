import PageHeader from "../components/layout/PageHeader.jsx";
import ExperimentCatalog from "../features/experiments/ExperimentCatalog.jsx";
import { mockExperiments } from "../data/mockExperiments.js";

export default function ExperimentsPage() {
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="THE VIRTUAL LAB"
        title="Explore experiments"
        description="Build understanding through hands-on science. Choose a lab and start exploring."
      />
      <ExperimentCatalog experiments={mockExperiments} />
      <p className="data-disclaimer">
        Experiment progress is sample data for preview and does not represent
        real student records.
      </p>
    </div>
  );
}
