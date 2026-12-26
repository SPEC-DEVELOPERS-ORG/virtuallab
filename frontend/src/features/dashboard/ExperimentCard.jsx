import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/common/Icon.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";

const experimentIllustrations = {
  "ohms-law": "/illustrations/ohms-law.svg",
  "simple-pendulum": "/illustrations/pendulum.svg",
  "hookes-law": "/illustrations/hookes-law.svg",
};

export default function ExperimentCard({ experiment, progress = null }) {
  const fallbackImage =
    experiment.image || experimentIllustrations[experiment.slug];
  const [imageSource, setImageSource] = useState(
    experiment.photo || fallbackImage,
  );
  const hasProgress = Boolean(progress && typeof progress === "object");
  const status = progress?.status;
  const currentStep = Number.isFinite(progress?.currentStep)
    ? progress.currentStep
    : null;
  const completedStepCount = Array.isArray(progress?.completedSteps)
    ? progress.completedSteps.length
    : null;
  const quizReady =
    status === "in_progress" &&
    Number(experiment.totalSteps) > 0 &&
    completedStepCount >= Number(experiment.totalSteps);
  const isGuidedExperiment = experiment.slug === "ohms-law";
  const action = !isGuidedExperiment
    ? "Coming soon"
    : status === "completed"
    ? "Review results"
    : quizReady
      ? "Complete post-lab quiz"
      : status === "in_progress"
        ? "Resume lab"
        : status === "not_started"
          ? "Start lab"
          : "Open lab";
  const destination = status === "completed" || quizReady
    ? `/experiments/${experiment.slug}/summary`
    : `/experiments/${experiment.slug}/workspace`;
  return (
    <article className="experiment-card">
      <div className="experiment-image">
        {imageSource ? (
          <img
            src={imageSource}
            onError={() =>
              setImageSource(imageSource !== fallbackImage ? fallbackImage : "")
            }
            alt={`${experiment.title} illustration`}
          />
        ) : (
          <div className="experiment-image-placeholder" aria-hidden="true">
            <Icon name="flask" size={32} />
          </div>
        )}
        <span className="subject-pill">
          {experiment.subject || experiment.category || "Science"}
        </span>
        {experiment.duration && (
          <span className="duration-pill">
            <Icon name="clock" size={14} />
            {experiment.duration}
          </span>
        )}
      </div>
      <div className="experiment-body">
        <div className="experiment-title-row">
          <h3>{experiment.title}</h3>
          {status && <StatusBadge status={status.replaceAll("_", "-")} />}
        </div>
        <p className="experiment-description">{experiment.description}</p>
        <div className="learning-meta">
          <span>
            {experiment.gradeLevel ||
              `${experiment.objectives?.length || 0} learning objectives`}
          </span>
          {experiment.difficulty && <span>{experiment.difficulty}</span>}
        </div>
        {hasProgress &&
          (currentStep !== null || completedStepCount !== null) && (
            <div className="current-step">
              <span>YOUR PROGRESS</span>
              <strong>
                {currentStep !== null ? `Current step ${currentStep}` : null}
                {currentStep !== null && completedStepCount !== null
                  ? " · "
                  : null}
                {completedStepCount !== null
                  ? `${completedStepCount} steps completed`
                  : null}
              </strong>
            </div>
          )}
        {isGuidedExperiment ? (
          <Link
            to={destination}
            className={`button button-${status === "completed" ? "secondary" : "primary"} card-action`}
          >
            {action}
            <Icon name="arrow" size={16} />
          </Link>
        ) : (
          <button
            className="button button-primary card-action"
            type="button"
            disabled
          >
            {action}
          </button>
        )}
      </div>
    </article>
  );
}
