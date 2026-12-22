import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import LoadingSpinner from "../components/common/LoadingSpinner.jsx";
import PageHeader from "../components/layout/PageHeader.jsx";
import { fetchExperimentBySlug } from "../api/experiments.js";
import { submitExperimentQuiz } from "../api/progress.js";
import { useStudentProgress } from "../context/useStudentProgress.js";
import "../features/lab/PostLabSummary.css";

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "Unavailable";
  const totalSeconds = Math.floor(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return minutes ? `${minutes}m ${remainingSeconds}s` : `${remainingSeconds}s`;
}

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export default function PostLabSummaryPage() {
  const { experimentSlug } = useParams();
  const {
    records,
    loading: progressLoading,
    error: progressError,
    retry: retryProgress,
    upsertProgress,
    progressForExperiment,
  } = useStudentProgress();
  const [experimentResponse, setExperimentResponse] = useState({
    slug: null,
    experiment: null,
    error: "",
  });
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [results, setResults] = useState(null);
  const quizStartedAt = useRef(null);

  useEffect(() => {
    let active = true;
    fetchExperimentBySlug(experimentSlug)
      .then((data) => {
        if (active) {
          setExperimentResponse({ slug: experimentSlug, experiment: data, error: "" });
        }
      })
      .catch((error) => {
        if (active) {
          setExperimentResponse({
            slug: experimentSlug,
            experiment: null,
            error:
              error.response?.data?.error?.message ||
              error.message ||
              "Unable to load this experiment.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [experimentSlug]);

  useEffect(() => {
    quizStartedAt.current = Date.now();
  }, [experimentSlug]);

  const experimentLoading = experimentResponse.slug !== experimentSlug;
  const experiment = experimentLoading ? null : experimentResponse.experiment;
  const experimentError = experimentLoading ? "" : experimentResponse.error;

  const progress = useMemo(
    () => (experiment ? progressForExperiment(experiment) : null),
    [experiment, progressForExperiment],
  );
  const questions = Array.isArray(experiment?.quizQuestions)
    ? experiment.quizQuestions
    : [];
  const completedSteps = Array.isArray(progress?.completedSteps)
    ? progress.completedSteps.length
    : 0;
  const allStepsComplete =
    Number(experiment?.totalSteps || experiment?.steps?.length) > 0 &&
    completedSteps >= Number(experiment?.totalSteps || experiment?.steps?.length);
  const hasSavedResults = progress?.status === "completed";
  const submittedProgress = results?.progress;
  const summary = results?.summary;
  const displayedProgress = submittedProgress || progress;
  const displayedTotalScore = summary?.totalScore ?? displayedProgress?.totalScore;
  const displayedQuizScore = summary?.quizScore ?? displayedProgress?.quizScore;
  const displayedLabScore = summary?.labScore ?? displayedProgress?.labScore;
  const mistakes = Array.isArray(displayedProgress?.mistakes)
    ? displayedProgress.mistakes
    : [];
  const quizComplete = Boolean(summary || hasSavedResults);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError("");

    if (!experiment?.id) {
      setSubmitError("This experiment is missing its server identifier.");
      return;
    }

    if (!allStepsComplete) {
      setSubmitError("Finish all lab steps before submitting the quiz.");
      return;
    }

    if (!questions.length) {
      setSubmitError("Quiz questions are not available for this experiment.");
      return;
    }

    if (questions.some((_question, index) => !Number.isInteger(answers[index]))) {
      setSubmitError("Select one answer for every question before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const timeDeltaSeconds = Math.max(
        0,
        Math.floor((Date.now() - (quizStartedAt.current || Date.now())) / 1000),
      );
      const result = await submitExperimentQuiz(experiment.id, {
        answers: questions.map((_question, index) => answers[index]),
        timeDeltaSeconds,
      });
      setResults(result);
      upsertProgress(result.progress);
    } catch (error) {
      setSubmitError(
        error.response?.data?.error?.message ||
          error.message ||
          "Your quiz could not be submitted. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (experimentLoading || progressLoading) {
    return <LoadingSpinner label="Loading your lab summary…" />;
  }

  if (experimentError || progressError) {
    return (
      <div className="post-lab-page">
        <PageHeader eyebrow="POST-LAB" title="Summary unavailable" />
        <div className="empty-state" role="alert">
          <p>{experimentError || progressError}</p>
          {progressError && (
            <button
              className="text-link"
              type="button"
              onClick={retryProgress}
            >
              Retry progress
            </button>
          )}
          <Link className="text-link" to="/experiments">Return to experiments</Link>
        </div>
      </div>
    );
  }

  if (!experiment || !records) return null;

  return (
    <div className="page-stack post-lab-page">
      <PageHeader
        eyebrow="POST-LAB SUMMARY"
        title={experiment.title}
        description="Review recorded lab data, then check your understanding with the conceptual quiz."
      />

      {quizComplete ? (
        <section className="post-lab-results" aria-live="polite">
          <div className="post-lab-result-heading">
            <span className="eyebrow">LAB COMPLETE</span>
            <h2>Your results</h2>
            {formatDate(displayedProgress?.completedAt) && (
              <p>Completed {formatDate(displayedProgress.completedAt)}</p>
            )}
          </div>
          <div className="post-lab-score-grid">
            <article className="post-lab-score-card post-lab-score-featured">
              <span>Final score</span>
              <strong>{displayedTotalScore ?? "Unavailable"}{displayedTotalScore == null ? "" : "%"}</strong>
              <small>Server-calculated combined score</small>
            </article>
            <article className="post-lab-score-card">
              <span>Lab score</span>
              <strong>{displayedLabScore ?? "Unavailable"}{displayedLabScore == null ? "" : "%"}</strong>
            </article>
            <article className="post-lab-score-card">
              <span>Quiz score</span>
              <strong>{displayedQuizScore ?? "Unavailable"}{displayedQuizScore == null ? "" : "%"}</strong>
              {summary && (
                <small>{summary.correctCount} of {summary.totalQuestions} correct</small>
              )}
            </article>
            <article className="post-lab-score-card">
              <span>Time spent</span>
              <strong>{formatDuration(displayedProgress?.timeSpentSeconds)}</strong>
            </article>
          </div>
          <section className="post-lab-mistakes">
            <div>
              <span className="eyebrow">REFLECTION</span>
              <h3>Mistake summary</h3>
            </div>
            {mistakes.length ? (
              <ul>
                {mistakes.map((mistake, index) => (
                  <li key={`${mistake.code || "mistake"}-${mistake.timestamp || index}`}>
                    <strong>{mistake.code || "Recorded mistake"}</strong>
                    <span>{mistake.message || "Details unavailable"}</span>
                    {mistake.stepNumber && <small>Step {mistake.stepNumber}</small>}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No mistakes were recorded for this lab.</p>
            )}
          </section>
        </section>
      ) : allStepsComplete ? (
        <section className="post-lab-quiz">
          <div className="post-lab-quiz-intro">
            <span className="eyebrow">CONCEPTUAL QUIZ</span>
            <h2>Check your understanding</h2>
            <p>
              Choose one answer for each question. Your final score is calculated
              by the server after submission.
            </p>
          </div>
          {questions.length ? (
            <form onSubmit={handleSubmit}>
              {questions.map((question, questionIndex) => (
                <fieldset className="post-lab-question" key={`${questionIndex}-${question.question}`}>
                  <legend>
                    <span>Question {questionIndex + 1}</span>
                    {question.question}
                  </legend>
                  <div className="post-lab-options">
                    {question.options.map((option, optionIndex) => (
                      <label className="post-lab-option" key={option}>
                        <input
                          type="radio"
                          name={`question-${questionIndex}`}
                          value={optionIndex}
                          checked={answers[questionIndex] === optionIndex}
                          onChange={() =>
                            setAnswers((previous) => ({
                              ...previous,
                              [questionIndex]: optionIndex,
                            }))
                          }
                        />
                        <span>{option}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              {submitError && <p className="form-message" role="alert">{submitError}</p>}
              <button
                className="button button-primary post-lab-submit"
                type="submit"
                disabled={submitting}
              >
                {submitting ? "Submitting…" : "Submit quiz and view results"}
              </button>
            </form>
          ) : (
            <div className="empty-state" role="status">
              <h3>Quiz unavailable</h3>
              <p>The experiment API did not provide conceptual quiz questions.</p>
            </div>
          )}
        </section>
      ) : (
        <div className="empty-state post-lab-incomplete">
          <h2>Finish the lab to continue</h2>
          <p>
            {completedSteps} of {experiment.totalSteps || experiment.steps?.length || "the"} steps are recorded as complete. The post-lab quiz unlocks after all steps are complete.
          </p>
          <Link
            className="button button-primary"
            to={`/experiments/${experiment.slug}/workspace`}
          >
            Resume lab
          </Link>
        </div>
      )}

      <Link className="text-link post-lab-back" to="/experiments">
        ← Back to experiments
      </Link>
    </div>
  );
}