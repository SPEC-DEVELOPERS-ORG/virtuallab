import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/common/Icon.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";

export default function ExperimentCard({ experiment }) {
  const [imageSource, setImageSource] = useState(
    experiment.photo || experiment.image,
  );
  const action =
    experiment.status === "in-progress"
      ? "Resume lab"
      : experiment.status === "completed"
        ? "Review lab"
        : "Start lab";
  return (
    <article className="experiment-card">
      <div className="experiment-image">
        <img
          src={imageSource}
          onError={() => setImageSource(experiment.image)}
          alt={`${experiment.title} ${experiment.photo && imageSource === experiment.photo ? "laboratory photograph" : "scientific illustration"}`}
        />
        <span className="subject-pill">{experiment.subject}</span>
        <span className="duration-pill">
          <Icon name="clock" size={14} />
          {experiment.duration}
        </span>
      </div>
      <div className="experiment-body">
        <div className="experiment-title-row">
          <h3>{experiment.title}</h3>
          <StatusBadge status={experiment.status} />
        </div>
        <p className="experiment-description">{experiment.description}</p>
        <div className="learning-meta">
          <span>{experiment.gradeLevel}</span>
          <span>{experiment.difficulty}</span>
        </div>
        <div className="current-step">
          <span>YOUR CURRENT STEP</span>
          <strong>{experiment.currentStep}</strong>
        </div>
        <div className="progress-meta">
          <span>Lab progress</span>
          <strong>{experiment.progress}%</strong>
        </div>
        <div className="progress-track">
          <span style={{ width: `${experiment.progress}%` }} />
        </div>
        <Link
          to={`/experiments/${experiment.id}/workspace`}
          className={`button button-${experiment.status === "completed" ? "secondary" : "primary"} card-action`}
        >
          {action}
          <Icon name="arrow" size={16} />
        </Link>
      </div>
    </article>
  );
}
