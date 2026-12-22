import api from "./axios.js";

export async function fetchExperiments() {
  const response = await api.get("/experiments");
  const experiments = response.data?.data;

  if (!Array.isArray(experiments)) {
    throw new Error(
      "The experiments response did not contain an experiment list.",
    );
  }

  return experiments.map((experiment) => ({
    ...experiment,
    id: experiment._id || experiment.id,
  }));
}

export async function fetchExperimentBySlug(slug) {
  const response = await api.get(`/experiments/${slug}`);
  const experiment = response.data?.data;

  if (!experiment || typeof experiment !== "object") {
    throw new Error("The experiment response did not contain an experiment.");
  }

  return {
    ...experiment,
    id: experiment._id || experiment.id,
  };
}
