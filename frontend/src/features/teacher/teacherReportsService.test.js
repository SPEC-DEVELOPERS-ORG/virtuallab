import test from "node:test";
import assert from "node:assert/strict";
import api from "../../api/axios.js";
import {
  buildReportsQueryParams,
  fetchStudentReports,
  mapStudentReportsResponse,
  normalizeReportsApiError,
} from "./teacherReportsService.js";

test("buildReportsQueryParams maps UI filters to backend query contract", () => {
  assert.deepEqual(
    buildReportsQueryParams({
      search: "  abebe ",
      experiment: "ohms-law",
      status: "completed",
      sortBy: "averageScore",
      sortOrder: "desc",
    }),
    {
      search: "abebe",
      experimentSlug: "ohms-law",
      status: "completed",
      sortBy: "averageScore",
      sortOrder: "desc",
    },
  );

  assert.deepEqual(
    buildReportsQueryParams({
      search: "",
      experiment: "all",
      status: "all",
      sortBy: "invalidField",
    }),
    {},
  );
});

test("fetchStudentReports calls GET /reports/students on shared Axios instance", async () => {
  const originalGet = api.get;
  const calls = [];

  api.get = async (url, config) => {
    calls.push({ url, config });
    return { data: { success: true, data: { summary: {}, experiments: [], students: [] } } };
  };

  try {
    const result = await fetchStudentReports({
      experimentSlug: "ohms-law",
      status: "all",
      search: "",
    });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "/reports/students");
    assert.deepEqual(calls[0].config.params, { experimentSlug: "ohms-law" });
    assert.deepEqual(result, {
      success: true,
      data: { summary: {}, experiments: [], students: [] },
    });
  } finally {
    api.get = originalGet;
  }
});

test("mapStudentReportsResponse maps backend GET /api/v1/reports/students payload", () => {
  const mapped = mapStudentReportsResponse({
    success: true,
    data: {
      summary: {
        totalStudents: 2,
        totalExperiments: 2,
        totalCompletedLabs: 1,
        averageScore: 98,
      },
      experiments: [
        { _id: "exp1", slug: "ohms-law", title: "Ohm's Law Circuit Builder", totalSteps: 3 },
        { _id: "exp2", slug: "simple-pendulum", title: "Simple Pendulum", totalSteps: 3 },
      ],
      students: [
        {
          studentId: "stu1",
          fullName: "Abebe Bikila",
          email: "abebe@school.edu",
          gradeLevel: "Grade 11",
          school: "Addis High",
          completedCount: 1,
          inProgressCount: 1,
          averageScore: 98,
          totalTimeSpentSeconds: 330,
          totalMistakes: 1,
          experiments: [
            {
              experimentId: "exp1",
              slug: "ohms-law",
              title: "Ohm's Law Circuit Builder",
              status: "completed",
              currentStep: 3,
              completedStepsCount: 3,
              totalSteps: 3,
              labScore: 95,
              quizScore: 100,
              totalScore: 98,
              timeSpentSeconds: 240,
              hintsUsed: 0,
              mistakesCount: 1,
              mistakes: [
                { stepNumber: 1, code: "SHORT_CIRCUIT", message: "Direct wire across battery" },
              ],
              completedAt: "2026-12-20T10:00:00.000Z",
              updatedAt: "2026-12-20T10:00:00.000Z",
            },
            {
              experimentId: "exp2",
              slug: "simple-pendulum",
              title: "Simple Pendulum",
              status: "in_progress",
              currentStep: 2,
              completedStepsCount: 1,
              totalSteps: 3,
              labScore: null,
              quizScore: null,
              totalScore: null,
              timeSpentSeconds: 90,
              hintsUsed: 1,
              mistakesCount: 0,
              mistakes: [],
              completedAt: null,
              updatedAt: "2026-12-20T10:15:00.000Z",
            },
          ],
        },
        {
          studentId: "stu2",
          fullName: "Chaltu Lemma",
          email: "chaltu@school.edu",
          gradeLevel: "Grade 12",
          school: null,
          completedCount: 0,
          inProgressCount: 0,
          averageScore: null,
          totalTimeSpentSeconds: 0,
          totalMistakes: 0,
          experiments: [
            {
              experimentId: "exp1",
              slug: "ohms-law",
              title: "Ohm's Law Circuit Builder",
              status: "not_started",
              currentStep: 1,
              completedStepsCount: 0,
              totalSteps: 3,
              labScore: null,
              quizScore: null,
              totalScore: null,
              timeSpentSeconds: 0,
              hintsUsed: 0,
              mistakesCount: 0,
              mistakes: [],
              completedAt: null,
              updatedAt: null,
            },
            {
              experimentId: "exp2",
              slug: "simple-pendulum",
              title: "Simple Pendulum",
              status: "not_started",
              currentStep: 1,
              completedStepsCount: 0,
              totalSteps: 3,
              labScore: null,
              quizScore: null,
              totalScore: null,
              timeSpentSeconds: 0,
              hintsUsed: 0,
              mistakesCount: 0,
              mistakes: [],
              completedAt: null,
              updatedAt: null,
            },
          ],
        },
      ],
    },
  });

  assert.deepEqual(mapped.summary, {
    totalStudents: 2,
    totalExperiments: 2,
    completedCount: 1,
    averageScore: 98,
    totalMistakes: 1,
  });

  assert.deepEqual(mapped.experimentOptions, [
    { value: "ohms-law", label: "Ohm's Law Circuit Builder" },
    { value: "simple-pendulum", label: "Simple Pendulum" },
  ]);

  assert.equal(mapped.studentRows.length, 4);
  assert.equal(mapped.studentRows[0].studentName, "Abebe Bikila");
  assert.equal(mapped.studentRows[0].totalScore, 98);
  assert.equal(mapped.studentRows[0].mistakeCount, 1);
  assert.equal(mapped.studentRows[0].mistakes[0].code, "SHORT_CIRCUIT");
  assert.equal(mapped.studentRows[1].status, "in_progress");
  assert.equal(mapped.studentRows[2].status, "not_started");
  assert.equal(mapped.studentRows[2].lastActivityLabel, "—");

  assert.equal(mapped.experimentReports.length, 2);
  assert.deepEqual(mapped.experimentReports[0], {
    id: "exp1",
    slug: "ohms-law",
    title: "Ohm's Law Circuit Builder",
    totalSteps: 3,
    totalEntries: 2,
    completedCount: 1,
    inProgressCount: 0,
    completionRate: 50,
    averageScore: 98,
    averageTimeSeconds: 120,
    totalMistakes: 1,
  });
  assert.equal(mapped.experimentReports[1].averageScore, null);
});

test("normalizeReportsApiError handles 403, 404, and network failures", () => {
  const forbidden = normalizeReportsApiError({
    response: {
      status: 403,
      data: {
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "Insufficient role permissions.",
        },
      },
    },
  });

  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.code, "FORBIDDEN");
  assert.equal(forbidden.message, "Insufficient role permissions.");
  assert.equal(forbidden.isUnauthorized, true);

  const notFound = normalizeReportsApiError({ response: { status: 404, data: {} } });
  assert.equal(notFound.status, 404);
  assert.equal(notFound.code, "ENDPOINT_NOT_FOUND");
  assert.equal(notFound.isUnauthorized, false);

  const network = normalizeReportsApiError(new Error("Network Error"));
  assert.equal(network.status, null);
  assert.equal(network.code, "NETWORK_ERROR");
  assert.equal(network.isUnauthorized, false);
});
