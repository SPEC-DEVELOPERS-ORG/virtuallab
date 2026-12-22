import api from "../../api/axios.js";

const TEACHER_REPORTS_ENDPOINT = "/reports/students";

const ALLOWED_STATUSES = new Set(["not_started", "in_progress", "completed"]);
const ALLOWED_SORT_FIELDS = new Set([
  "fullName",
  "averageScore",
  "totalTimeSpentSeconds",
  "completedCount",
]);

/**
 * Normalizes an Axios/API error into a consistent UI error object
 * matching VirtualLab's `{ success: false, error: { code, message } }` convention.
 * @param {unknown} error
 * @returns {{ status: number | null, code: string, message: string, isUnauthorized: boolean }}
 */
export function normalizeReportsApiError(error) {
  const status = error?.response?.status ?? null;
  const apiError = error?.response?.data?.error;
  const code =
    apiError?.code ||
    (status === 401
      ? "UNAUTHORIZED"
      : status === 403
        ? "FORBIDDEN"
        : status === 404
          ? "ENDPOINT_NOT_FOUND"
          : status
            ? `HTTP_${status}`
            : "NETWORK_ERROR");

  let message = apiError?.message || error?.response?.data?.message;

  if (!message) {
    if (status === 401) {
      message = "Your session is missing or expired. Please sign in as a teacher.";
    } else if (status === 403) {
      message = "Access restricted. Only teacher accounts can view student reports.";
    } else if (status === 404) {
      message =
        "The requested teacher report resource or experiment could not be found.";
    } else if (status >= 500) {
      message = "The server encountered an error while loading student reports.";
    } else {
      message =
        "Unable to reach the server. Check your connection and verify the backend is running.";
    }
  }

  return {
    status,
    code,
    message,
    isUnauthorized: status === 401 || status === 403,
  };
}

/**
 * Formats an ISO timestamp for display in report tables.
 * @param {string | null | undefined} value
 * @returns {string}
 */
export function formatActivityTimestamp(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Builds backend-compatible query parameters for `GET /api/v1/reports/students`.
 * Matches `backend/services/report.service.js`.
 * @param {{
 *   search?: string,
 *   experiment?: string,
 *   status?: string,
 *   sortBy?: string,
 *   sortOrder?: string,
 * }} [filters]
 */
export function buildReportsQueryParams(filters = {}) {
  const params = {};

  if (typeof filters.search === "string" && filters.search.trim()) {
    params.search = filters.search.trim();
  }

  if (filters.experiment && filters.experiment !== "all") {
    params.experimentSlug = filters.experiment;
  }

  if (filters.status && ALLOWED_STATUSES.has(filters.status)) {
    params.status = filters.status;
  }

  if (filters.sortBy && ALLOWED_SORT_FIELDS.has(filters.sortBy)) {
    params.sortBy = filters.sortBy;
  }

  if (filters.sortOrder === "asc" || filters.sortOrder === "desc") {
    params.sortOrder = filters.sortOrder;
  }

  return params;
}

/**
 * Maps the `GET /api/v1/reports/students` JSON response (`{ success, data: { summary, experiments, students } }`)
 * into UI view models for the Teacher Dashboard components.
 *
 * @param {unknown} payload
 */
export function mapStudentReportsResponse(payload) {
  const data = payload?.data ?? payload;
  if (!data || typeof data !== "object") {
    return {
      summary: null,
      experimentOptions: [],
      studentRows: [],
      experimentReports: [],
    };
  }

  const rawSummary = data.summary || null;
  const rawExperiments = Array.isArray(data.experiments) ? data.experiments : [];
  const rawStudents = Array.isArray(data.students) ? data.students : [];

  const totalMistakes = rawStudents.reduce(
    (sum, student) => sum + (typeof student.totalMistakes === "number" ? student.totalMistakes : 0),
    0,
  );

  const summary = rawSummary
    ? {
        totalStudents: rawSummary.totalStudents ?? rawStudents.length,
        totalExperiments: rawSummary.totalExperiments ?? rawExperiments.length,
        completedCount: rawSummary.totalCompletedLabs ?? 0,
        averageScore: rawSummary.averageScore ?? null,
        totalMistakes,
      }
    : null;

  const experimentOptions = rawExperiments
    .filter((exp) => exp?.slug && exp?.title)
    .map((exp) => ({
      value: exp.slug,
      label: exp.title,
    }));

  const studentRows = [];
  const experimentEntryBuckets = new Map();

  for (const exp of rawExperiments) {
    const key = exp.slug || String(exp._id || "");
    if (key) {
      experimentEntryBuckets.set(key, {
        id: String(exp._id || exp.slug),
        slug: exp.slug,
        title: exp.title,
        totalSteps: typeof exp.totalSteps === "number" ? exp.totalSteps : 0,
        entries: [],
      });
    }
  }

  for (const student of rawStudents) {
    const studentId = String(student.studentId || student._id || student.email || "");
    const experiments = Array.isArray(student.experiments) ? student.experiments : [];

    for (const exp of experiments) {
      const expKey = exp.slug || String(exp.experimentId || "");
      const rowId = `${studentId}:${String(exp.experimentId || exp.slug || exp.title)}`;

      studentRows.push({
        id: rowId,
        studentId,
        studentName: student.fullName || "—",
        studentEmail: student.email || "",
        gradeLevel: student.gradeLevel || null,
        school: student.school || null,
        experimentId: exp.experimentId ? String(exp.experimentId) : null,
        experimentSlug: exp.slug || "",
        experimentTitle: exp.title || "—",
        status: exp.status || "not_started",
        currentStep: exp.currentStep ?? 1,
        completedStepsCount: exp.completedStepsCount ?? 0,
        totalSteps: exp.totalSteps ?? 0,
        labScore: exp.labScore ?? null,
        quizScore: exp.quizScore ?? null,
        totalScore: exp.totalScore ?? null,
        timeSpentSeconds: typeof exp.timeSpentSeconds === "number" ? exp.timeSpentSeconds : 0,
        hintsUsed: typeof exp.hintsUsed === "number" ? exp.hintsUsed : 0,
        mistakeCount: typeof exp.mistakesCount === "number" ? exp.mistakesCount : 0,
        mistakes: Array.isArray(exp.mistakes) ? exp.mistakes : [],
        completedAt: exp.completedAt || null,
        updatedAt: exp.updatedAt || null,
        lastActivityLabel: formatActivityTimestamp(exp.completedAt || exp.updatedAt),
      });

      if (expKey) {
        if (!experimentEntryBuckets.has(expKey)) {
          experimentEntryBuckets.set(expKey, {
            id: String(exp.experimentId || expKey),
            slug: exp.slug || expKey,
            title: exp.title || "—",
            totalSteps: typeof exp.totalSteps === "number" ? exp.totalSteps : 0,
            entries: [],
          });
        }
        experimentEntryBuckets.get(expKey).entries.push(exp);
      }
    }
  }

  const experimentReports = Array.from(experimentEntryBuckets.values()).map((bucket) => {
    const entries = bucket.entries;
    const totalEntries = entries.length;
    const completedCount = entries.filter((e) => e.status === "completed").length;
    const inProgressCount = entries.filter((e) => e.status === "in_progress").length;
    const scoredValues = entries
      .map((e) => e.totalScore)
      .filter((score) => typeof score === "number" && !Number.isNaN(score));
    const averageScore =
      scoredValues.length > 0
        ? Math.round(scoredValues.reduce((sum, s) => sum + s, 0) / scoredValues.length)
        : null;
    const averageTimeSeconds =
      totalEntries > 0
        ? Math.round(
            entries.reduce(
              (sum, e) => sum + (typeof e.timeSpentSeconds === "number" ? e.timeSpentSeconds : 0),
              0,
            ) / totalEntries,
          )
        : null;
    const totalMistakes = entries.reduce(
      (sum, e) => sum + (typeof e.mistakesCount === "number" ? e.mistakesCount : 0),
      0,
    );
    const completionRate =
      totalEntries > 0 ? Math.round((completedCount / totalEntries) * 100) : 0;

    return {
      id: bucket.id,
      slug: bucket.slug,
      title: bucket.title,
      totalSteps: bucket.totalSteps,
      totalEntries,
      completedCount,
      inProgressCount,
      completionRate,
      averageScore,
      averageTimeSeconds,
      totalMistakes,
    };
  });

  return {
    summary,
    experimentOptions,
    studentRows,
    experimentReports,
  };
}

/**
 * Fetches student progress reports for teachers using the shared Axios client.
 *
 * @param {Record<string, string | number | undefined>} [params]
 * @param {AbortSignal} [signal]
 * @returns {Promise<unknown>}
 */
export async function fetchStudentReports(params = {}, signal) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "" && value !== "all",
    ),
  );

  const response = await api.get(TEACHER_REPORTS_ENDPOINT, {
    params: cleanParams,
    signal,
  });

  return response.data;
}
