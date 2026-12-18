import "./StepTracker.css";
export default function StepTracker({
    steps,
    currentStep,
    completedSteps,
    errorStep,
}) {
    return (
        <aside className="step-tracker">
            <div className="step-tracker-header">
                <h2>Experiment Steps</h2>

                <p>
                    {completedSteps.length} of {steps.length} completed
                </p>
            </div>

            <div className="step-list">
                {steps.map((step) => {
                    const isCompleted = completedSteps.includes(
                        step.stepNumber
                    );

                    const isCurrent = currentStep === step.stepNumber;

                    const isLocked =
                        step.stepNumber > currentStep &&
                        !isCompleted;

                    let status = "locked";

                    if (isCompleted) {
                        status = "completed";
                    } else if (isCurrent) {
                        status = errorStep === step.stepNumber ? "error" : "current";
                    }

                    return (
                        <div
                            key={step.stepNumber}
                            className={`step-item ${status}`}
                        >
                            <div className="step-number">
                                {isCompleted ? "✓" : step.stepNumber}
                            </div>

                            <div className="step-info">
                                <h3>{step.title}</h3>

                                <p>
                                    {isCompleted
                                        ? "Completed"
                                        : isCurrent
                                            ? "Current step"
                                            : "Locked"}
                                </p>
                            </div>

                            {isLocked && (
                                <span className="lock-icon">🔒</span>
                            )}
                        </div>
                    );
                })}
            </div>
        </aside>
    );
}
