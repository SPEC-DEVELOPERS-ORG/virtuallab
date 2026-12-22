import { useCallback, useEffect, useMemo, useState } from "react";
import {
  buildReportsQueryParams,
  fetchStudentReports,
  mapStudentReportsResponse,
  normalizeReportsApiError,
} from "./teacherReportsService.js";

const INITIAL_FILTERS = {
  search: "",
  experiment: "all",
  status: "all",
  sortBy: "fullName",
  sortOrder: "asc",
};

const SEARCH_DEBOUNCE_MS = 250;

/**
 * Manages Teacher Dashboard UI state, filter controls, and API lifecycle
 * for `GET /api/v1/reports/students`.
 *
 * @param {{ enabled?: boolean, previewState?: "loading" | "error" | "unauthorized" | "empty" | null }} [options]
 */
export function useTeacherReports({ enabled = true, previewState = null } = {}) {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(Boolean(enabled && !previewState));
  const [error, setError] = useState(null);
  const [rawResponse, setRawResponse] = useState(null);
  const [knownExperimentOptions, setKnownExperimentOptions] = useState([]);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const queryParams = useMemo(
    () =>
      buildReportsQueryParams({
        search: debouncedSearch,
        experiment: filters.experiment,
        status: filters.status,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      }),
    [debouncedSearch, filters.experiment, filters.status, filters.sortBy, filters.sortOrder],
  );

  const refetch = useCallback(() => {
    setReloadTick((tick) => tick + 1);
  }, []);

  const updateFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setDebouncedSearch("");
  }, []);

  useEffect(() => {
    if (!enabled || previewState) {
      return undefined;
    }

    const controller = new AbortController();
    let active = true;

    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setLoading(true);
        setError(null);
        return fetchStudentReports(queryParams, controller.signal);
      })
      .then((payload) => {
        if (!active || payload === null) return;
        setRawResponse(payload);
        setLastUpdatedAt(new Date());

        const mapped = mapStudentReportsResponse(payload);
        if (mapped.experimentOptions.length > 0) {
          setKnownExperimentOptions((prev) => {
            if (filters.experiment === "all" || prev.length === 0) {
              return mapped.experimentOptions;
            }
            const merged = new Map(prev.map((opt) => [opt.value, opt]));
            for (const opt of mapped.experimentOptions) {
              merged.set(opt.value, opt);
            }
            return Array.from(merged.values());
          });
        }
      })
      .catch((err) => {
        if (!active || err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
          return;
        }
        setError(normalizeReportsApiError(err));
        setRawResponse(null);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [enabled, previewState, queryParams, filters.experiment, reloadTick]);

  const mappedData = useMemo(() => {
    if (previewState) {
      return {
        summary: null,
        experimentOptions: [],
        studentRows: [],
        experimentReports: [],
      };
    }
    return mapStudentReportsResponse(rawResponse);
  }, [previewState, rawResponse]);

  const experimentOptions =
    knownExperimentOptions.length > 0
      ? knownExperimentOptions
      : mappedData.experimentOptions;

  const studentRows = mappedData.studentRows;
  const experimentReports = mappedData.experimentReports;
  const summaryMetrics = mappedData.summary;

  const effectiveStatus = previewState
    ? previewState
    : !enabled
      ? "unauthorized"
      : loading
        ? "loading"
        : error?.isUnauthorized
          ? "unauthorized"
          : error
            ? "error"
            : studentRows.length === 0
              ? "empty"
              : "ready";

  const effectiveError =
    previewState === "error"
      ? {
          status: 503,
          code: "PREVIEW_ERROR",
          message: "Preview error state: unable to load student reports from the server.",
          isUnauthorized: false,
        }
      : previewState === "unauthorized"
        ? {
            status: 403,
            code: "FORBIDDEN",
            message: "Access restricted. Only teacher accounts can view student reports.",
            isUnauthorized: true,
          }
        : error;

  const hasActiveFilters =
    filters.search.trim() !== "" ||
    filters.experiment !== "all" ||
    filters.status !== "all";

  return {
    viewStatus: effectiveStatus,
    loading: effectiveStatus === "loading",
    error: effectiveError,
    rawResponse,
    lastUpdatedAt,
    summaryMetrics,
    studentRows,
    experimentReports,
    experimentOptions,
    filters,
    hasActiveFilters,
    updateFilter,
    resetFilters,
    refetch,
  };
}
