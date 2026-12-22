import api from "./axios.js";

export async function fetchMyProgress() {
  const response = await api.get("/progress/me");
  const records = response.data?.data;

  if (!Array.isArray(records)) {
    throw new Error("The progress response did not contain a progress list.");
  }

  return records;
}

export async function fetchExperimentProgress(experimentId) {
  const response = await api.get(`/progress/${experimentId}`);
  const progress = response.data?.data;

  if (!progress || typeof progress !== "object") {
    throw new Error("The progress response did not contain a progress record.");
  }

  return progress;
}

export async function submitExperimentQuiz(experimentId, payload) {
  const response = await api.post(
    `/progress/${experimentId}/complete`,
    payload,
  );
  const result = response.data?.data;

  if (!result?.progress || !result?.summary) {
    throw new Error("The completion response did not contain quiz results.");
  }

  return result;
}
