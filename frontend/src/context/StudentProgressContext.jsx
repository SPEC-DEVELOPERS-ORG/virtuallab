import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchMyProgress } from "../api/progress.js";
import { useAuth } from "./useAuth.js";
import { StudentProgressContext } from "./student-progress-context.js";

function getErrorMessage(error) {
  return (
    error.response?.data?.error?.message ||
    error.message ||
    "Unable to load your progress. Check your connection and try again."
  );
}

function createProgressIndexes(records) {
  const bySlug = {};
  const byId = {};

  for (const record of records || []) {
    const experimentRef = record.experimentId ?? record.experiment;
    const slug =
      (typeof experimentRef === "object" && experimentRef?.slug) ||
      record.experimentSlug;
    const id =
      (typeof experimentRef === "object" &&
        (experimentRef?._id || experimentRef?.id)) ||
      (typeof experimentRef === "string" ? experimentRef : null);

    if (slug) bySlug[slug] = record;
    if (id) byId[String(id)] = record;
  }

  return { bySlug, byId };
}

export function StudentProgressProvider({ children }) {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  // AuthContext's sanitized backend user contains `id`; `_id` is supported for
  // compatible user objects returned by other established auth responses.
  const userId = user?.id ?? user?._id ?? null;
  const identityKey = isStudent && userId ? String(userId) : null;
  const requestVersion = useRef(0);
  const [progressState, setProgressState] = useState({
    identityKey: null,
    records: null,
    loading: false,
    error: "",
  });

  // Do not expose a previous account's records during the render before the
  // identity-specific fetch effect has run.
  const currentState =
    progressState.identityKey === identityKey
      ? progressState
      : {
          records: null,
          loading: Boolean(identityKey),
          error: "",
        };
  const records = currentState.records;
  const loading = currentState.loading;
  const error = currentState.error;

  const retry = useCallback(async () => {
    if (!identityKey) {
      setProgressState({
        identityKey,
        records: null,
        loading: false,
        error: isStudent
          ? "Unable to identify your account. Sign in again and retry."
          : "",
      });
      return;
    }

    const requestId = ++requestVersion.current;
    setProgressState({
      identityKey,
      records: null,
      loading: true,
      error: "",
    });

    try {
      const result = await fetchMyProgress();
      if (requestVersion.current === requestId) {
        setProgressState({
          identityKey,
          records: result,
          loading: false,
          error: "",
        });
      }
    } catch (requestError) {
      if (requestVersion.current === requestId) {
        setProgressState({
          identityKey,
          records: null,
          loading: false,
          error: getErrorMessage(requestError),
        });
      }
    }
  }, [identityKey, isStudent]);

  const upsertProgress = useCallback((updatedRecord) => {
    setProgressState((previous) => {
      if (
        previous.identityKey !== identityKey ||
        !Array.isArray(previous.records)
      ) {
        return previous;
      }

      const updatedId = String(updatedRecord.experimentId?._id || updatedRecord.experimentId || "");
      const updatedSlug = updatedRecord.experimentId?.slug;
      const remaining = previous.records.filter((record) => {
        const reference = record.experimentId ?? record.experiment;
        const id = String(
          (typeof reference === "object" && (reference?._id || reference?.id)) ||
            reference ||
            "",
        );
        return id !== updatedId && !(updatedSlug && reference?.slug === updatedSlug);
      });

      return { ...previous, records: [...remaining, updatedRecord] };
    });
  }, [identityKey]);

  useEffect(() => {
    if (!identityKey) return undefined;

    let active = true;
    const requestId = ++requestVersion.current;
    fetchMyProgress()
      .then((result) => {
        if (active && requestVersion.current === requestId) {
          setProgressState({
            identityKey,
            records: result,
            loading: false,
            error: "",
          });
        }
      })
      .catch((requestError) => {
        if (active && requestVersion.current === requestId) {
          setProgressState({
            identityKey,
            records: null,
            loading: false,
            error: getErrorMessage(requestError),
          });
        }
      })
      .finally(() => {
        if (active && requestVersion.current === requestId) {
          setProgressState((previous) =>
            previous.identityKey === identityKey
              ? { ...previous, loading: false }
              : previous,
          );
        }
      });

    return () => {
      active = false;
      if (requestVersion.current === requestId) {
        requestVersion.current += 1;
      }
    };
  }, [identityKey]);

  const indexes = useMemo(() => createProgressIndexes(records), [records]);
  const progressForExperiment = useCallback(
    (experiment) => {
      if (!experiment) return null;
      const id = experiment._id || experiment.id;
      return (
        (experiment.slug && indexes.bySlug[experiment.slug]) ||
        (id && indexes.byId[String(id)]) ||
        (Array.isArray(records)
          ? {
              status: "not_started",
              currentStep: 1,
              completedSteps: [],
              mistakes: [],
              timeSpentSeconds: 0,
              derivedFromNoSavedRecord: true,
            }
          : null)
      );
    },
    [indexes, records],
  );

  const value = useMemo(
    () => ({
      records,
      loading,
      error,
      retry,
      upsertProgress,
      progressForExperiment,
      enabled: isStudent,
    }),
    [records, loading, error, retry, upsertProgress, progressForExperiment, isStudent],
  );

  return (
    <StudentProgressContext.Provider value={value}>
      {children}
    </StudentProgressContext.Provider>
  );
}