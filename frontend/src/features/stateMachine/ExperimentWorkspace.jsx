import { useEffect, useReducer, useRef, useState } from "react";
import { Stage, Layer, Rect, Circle, Line, Text } from "react-konva";
import { useNavigate, useParams } from "react-router-dom";
import StepTracker from "./StepTracker.jsx";
import { experimentStepConfigs } from "./experimentStepConfig.js";
import { initialStepState, stepTrackerReducer } from "./stepTrackerReducer.js";
import { validateStep } from "./validateStep.js";
import WorkspaceRestoreGate from "./WorkspaceRestoreGate.js";
import {
  loadProgress,
  retryQueuedProgress,
  saveProgress,
  hasPendingRemoteReset,
  hasQueuedProgress,
  createProgressSaveTracker,
  getLatestProgressRevision,
  progressSnapshotSignature,
  resetProgressLocally,
  selectRestoredProgress,
} from "./progressSyncService.js";

const LOCAL_PREFIX = "virtuallab-progress:";
const INITIAL_SAVE_RETRY_DELAY = 5000;
const MAX_SAVE_RETRY_DELAY = 60000;

function createInitialWorkspaceState() {
  return {
    components: [],
    topology: "none",
    metrics: { voltage: 0 },
    actions: { switchClosed: false },
    activeWarnings: [],
  };
}

export default function ExperimentWorkspace() {
  const { experimentId = "ohms-law" } = useParams();
  const navigate = useNavigate();
  const config = Object.hasOwn(experimentStepConfigs, experimentId)
    ? experimentStepConfigs[experimentId]
    : experimentStepConfigs["ohms-law"];
  const [progress, dispatch] = useReducer(stepTrackerReducer, initialStepState);
  const [workspaceState, setWorkspaceState] = useState(createInitialWorkspaceState);
  const [workspaceDirty, setWorkspaceDirty] = useState(false);
  const [feedback, setFeedback] = useState({
    kind: "info",
    message: "Start with the first step, then validate your setup.",
  });
  const [hintTarget, setHintTarget] = useState(null);
  const [syncState, setSyncState] = useState("loading");
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showWarning, setShowWarning] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [isRestoring, setIsRestoring] = useState(true);
  const elapsedSecondsRef = useRef(progress.elapsedSeconds);
  const progressSaveTrackerRef = useRef(createProgressSaveTracker());
  const queuedRetryRef = useRef(null);
  const retryTimerRef = useRef(null);
  const retryDelayRef = useRef(INITIAL_SAVE_RETRY_DELAY);
  const [retryNonce, setRetryNonce] = useState(0);
  const skipNextSyncRef = useRef(false);

  useEffect(() => {
    elapsedSecondsRef.current = progress.elapsedSeconds;
  }, [progress.elapsedSeconds]);

  const isFinished = progress.completedSteps.length === config.steps.length;
  const currentStep = config.steps.find((step) => step.stepNumber === progress.currentStep);
  const percent = Math.round((progress.completedSteps.length / config.steps.length) * 100);

  async function retryQueuedProgressOnce() {
    if (!queuedRetryRef.current) {
      const retry = retryQueuedProgress();
      queuedRetryRef.current = retry;
      const clearRetry = () => {
        if (queuedRetryRef.current === retry) {
          queuedRetryRef.current = null;
        }
      };
      retry.then(clearRetry, clearRetry);
    }
    return queuedRetryRef.current;
  }

  useEffect(() => {
    let active = true;
    async function restore() {
      setIsRestoring(true);
      setSyncState("loading");
      try {
        const localRaw = localStorage.getItem(`${LOCAL_PREFIX}${config.id}`);
        let local = null;
        if (localRaw) {
          try {
            local = JSON.parse(localRaw);
          } catch {
            local = null;
          }
        }

        const backend = await loadProgress(config.id);
        if (!active) return;

        const restored = selectRestoredProgress(
          local,
          backend,
          hasQueuedProgress(config.id),
        );
        if (restored.source === "local") {
          dispatch({ type: "LOAD_PROGRESS", progress: restored.value.progress });
          const restoredWorkspace =
            restored.value.workspaceState ||
            restored.value.progress.workspaceState;
          if (restoredWorkspace) setWorkspaceState(restoredWorkspace);
          setWorkspaceDirty(false);
          setSyncState(
            restored.value.needsRemoteReset
              ? "local-reset"
              : hasQueuedProgress(config.id)
                ? "offline"
                : backend
                  ? "synced"
                  : "offline",
          );
        } else if (restored.source === "backend") {
          dispatch({
            type: "LOAD_PROGRESS",
            progress: {
              currentStep: backend.currentStep,
              completedSteps: backend.completedSteps,
              mistakes: backend.mistakes || [],
              hintsUsed: backend.hintsUsed || 0,
              timeSpentSeconds: backend.timeSpentSeconds || 0,
            },
          });
          if (backend.workspaceState) setWorkspaceState(backend.workspaceState);
          setWorkspaceDirty(false);
          setSyncState("synced");
        } else {
          setSyncState("offline");
        }
      } catch {
        if (active) {
          setSyncState("offline");
          setFeedback({
            kind: "error",
            message: "Saved progress could not be restored. You can still start this lab locally.",
          });
        }
      } finally {
        if (active) {
          skipNextSyncRef.current = true;
          setIsRestoring(false);
        }
      }
    }
    restore();
    return () => {
      active = false;
    };
  }, [config.id]);

  useEffect(() => {
    const timer = window.setInterval(
      () => dispatch({ type: "TICK" }),
      1000,
    );
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => () => {
    if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
  }, []);

  useEffect(() => {
    async function syncWhenOnline(latestPayload, attempt) {
      setSyncState("saving");
      const saving = saveProgress(config.id, latestPayload);
      progressSaveTrackerRef.current.setRevision(
        attempt,
        getLatestProgressRevision(config.id),
      );
      const result = await saving;
      if (!progressSaveTrackerRef.current.complete(attempt, result)) return;
      if (result !== "superseded") setSyncState(result);
      if (result === "synced") {
        retryDelayRef.current = INITIAL_SAVE_RETRY_DELAY;
      }
      if (navigator.onLine && result === "synced") {
        let retryResult;
        try {
          retryResult = await retryQueuedProgressOnce();
        } catch {
          if (progressSaveTrackerRef.current.isLatest(attempt)) {
            setSyncState("offline");
          }
          return;
        }
        if (!progressSaveTrackerRef.current.isLatest(attempt)) return;
        if (hasPendingRemoteReset(config.id)) {
          setSyncState("local-reset");
        } else {
          setSyncState(retryResult.remaining ? "offline" : result);
        }
      } else if (
        result !== "synced" &&
        result !== "superseded" &&
        navigator.onLine
      ) {
        if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
        const delay = retryDelayRef.current;
        retryDelayRef.current = Math.min(delay * 2, MAX_SAVE_RETRY_DELAY);
        retryTimerRef.current = window.setTimeout(
          () => {
            retryTimerRef.current = null;
            setRetryNonce((value) => value + 1);
          },
          delay,
        );
      }
    }
    if (isRestoring) return;
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    if (
      workspaceDirty ||
      progress.completedSteps.length ||
      progress.hintsUsed ||
      progress.mistakes.length
    ) {

      const latestPayload = {
        status: isFinished ? "completed" : "in_progress",
        currentStep: progress.currentStep,
        completedSteps: progress.completedSteps,
        mistakes: progress.mistakes,
        hintsUsed: progress.hintsUsed,
        timeSpentSeconds: elapsedSecondsRef.current,
        workspaceState,
      };
      const signature = progressSnapshotSignature(config.id, latestPayload);
      const attempt = progressSaveTrackerRef.current.begin(signature);
      if (attempt) {
        if (retryTimerRef.current) {
          window.clearTimeout(retryTimerRef.current);
          retryTimerRef.current = null;
        }
        syncWhenOnline(latestPayload, attempt);
      }
    }
  }, [isRestoring, workspaceDirty, progress.completedSteps, progress.hintsUsed, progress.mistakes, progress.currentStep, isFinished, workspaceState, config.id, retryNonce]);

  useEffect(() => {
    if (isRestoring) return;
    let active = true;

    function retryPendingQueue(retryCurrentSnapshot = false) {
      if (!navigator.onLine || !hasQueuedProgress(config.id)) {
        if (retryCurrentSnapshot) {
          setRetryNonce((value) => value + 1);
        }
        return;
      }

      const saveVersion =
        progressSaveTrackerRef.current.getLatestAttemptId();
      retryQueuedProgressOnce().then(({ remaining, results }) => {
        if (!active) return;
        if (
          progressSaveTrackerRef.current.getLatestAttemptId() !== saveVersion
        ) {
          return;
        }
        results.forEach(({ experimentId, revision, progress, result }) => {
          if (
            experimentId === config.id &&
            result === "synced"
          ) {
            progressSaveTrackerRef.current.markSaved(
              progressSnapshotSignature(config.id, progress),
              revision,
              saveVersion,
            );
          }
        });
        if (retryCurrentSnapshot && !results.some(
          ({ experimentId, result }) =>
            experimentId === config.id && result === "synced",
        )) {
          setRetryNonce((value) => value + 1);
        }
        if (hasPendingRemoteReset(config.id)) {
          setSyncState("local-reset");
        } else {
          setSyncState(
            hasQueuedProgress(config.id) || remaining ? "offline" : "synced",
          );
        }
      }).catch(() => {
        if (active) {
          setSyncState("offline");
        }
      });
    }

    retryPendingQueue();
    function handleOnline() {
      retryPendingQueue(true);
    }

    window.addEventListener("online", handleOnline);
    return () => {
      active = false;
      window.removeEventListener("online", handleOnline);
    };
  }, [config.id, isRestoring]);

  function toggleComponent(component) {
    setWorkspaceDirty(true);
    setWorkspaceState((previous) => ({
      ...previous,
      components: previous.components.includes(component)
        ? previous.components.filter((item) => item !== component)
        : [...previous.components, component],
    }));
  }

  function closeSwitch() {
    if (workspaceState.actions.switchClosed) return;
    setWorkspaceDirty(true);
    setWorkspaceState((previous) => ({
      ...previous,
      actions: { ...previous.actions, switchClosed: true },
    }));
  }

  function triggerDanger() {
    setWorkspaceDirty(true);
    setWorkspaceState((previous) => ({
      ...previous,
      activeWarnings: ["SHORT_CIRCUIT"],
    }));
    setShowWarning({
      code: "SHORT_CIRCUIT",
      message: "The circuit can pass too much current.",
      correction: "Remove the short connection and keep the resistor in the circuit.",
      severity: "danger",
    });
    dispatch({
      type: "RECORD_MISTAKE",
      mistake: {
        stepNumber: progress.currentStep,
        code: "SHORT_CIRCUIT",
        message: "Short circuit configuration detected",
        timestamp: new Date().toISOString(),
      },
    });
  }

  function clearDanger() {
    setWorkspaceDirty(true);
    setWorkspaceState((previous) => ({ ...previous, activeWarnings: [] }));
    setShowWarning(null);
  }

  function handleHint() {
    if (!currentStep) return;
    dispatch({ type: "USE_HINT" });
    setHintTarget(currentStep.stepNumber);
    setFeedback({ kind: "hint", message: currentStep.hint });
  }

  function handleValidate() {
    if (!currentStep) return;
    const result = validateStep(currentStep, workspaceState);
    if (!result.valid) {
      setFeedback({ kind: "error", message: result.message });
      dispatch({
        type: "RECORD_MISTAKE",
        mistake: {
          stepNumber: currentStep.stepNumber,
          code: result.code,
          message: result.message,
          timestamp: new Date().toISOString(),
        },
      });
      if (result.warningSeverity === "danger" || result.code === "SHORT_CIRCUIT") {
        setShowWarning({
          code: result.code,
          message: result.message,
          correction: "Correct the highlighted setup, then validate again.",
          severity: result.warningSeverity || "danger",
        });
      }
      return;
    }
    dispatch({ type: "VALIDATION_SUCCESS", stepNumber: currentStep.stepNumber });
    setHintTarget(null);
    setFeedback({
      kind: "success",
      message: `Step ${currentStep.stepNumber} complete. ${
        progress.completedSteps.length + 1 === config.steps.length
          ? "You finished the experiment."
          : "The next step is now unlocked."
      }`,
    });
  }

  function handleReset() {
    const resetWorkspace = createInitialWorkspaceState();
    const resetProgress = {
      status: "not_started",
      currentStep: 1,
      completedSteps: [],
      mistakes: [],
      hintsUsed: 0,
      timeSpentSeconds: 0,
      workspaceState: resetWorkspace,
    };
    dispatch({ type: "RESET_PROGRESS" });
    progressSaveTrackerRef.current.reset();
    if (retryTimerRef.current) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    const resetSaved = resetProgressLocally(
      config.id,
      resetProgress,
      resetWorkspace,
    );
    setWorkspaceState(resetWorkspace);
    setWorkspaceDirty(false);
    setShowResetConfirm(false);
    setSyncState(resetSaved ? "local-reset" : "storage-error");
    setFeedback({
      kind: resetSaved ? "info" : "error",
      message: resetSaved
        ? "Progress restarted on this device. Server progress was not reset."
        : "Progress restarted for this session, but browser storage could not save the reset.",
    });
  }

  const elapsed = `${String(Math.floor(progress.elapsedSeconds / 60)).padStart(2, "0")}:${String(progress.elapsedSeconds % 60).padStart(2, "0")}`;

  return (
    <div className="guided-workspace">
      <header className="experiment-header">
        <div>
          <span className="eyebrow">GUIDED EXPERIMENT</span>
          <h1>{config.title}</h1>
        </div>
        <div className="experiment-header-actions">
          <div className="experiment-status">
            <span>{percent}% complete</span>
            <div className="experiment-progress"><span style={{ width: `${percent}%` }} /></div>
          </div>
          <div className="elapsed">Time <strong>{elapsed}</strong></div>
          <div className={`sync-status ${syncState}`}>
            {syncState === "offline"
              ? "Waiting to sync"
              : syncState === "local-reset"
                ? "Reset saved on this device"
                : syncState === "storage-error"
                  ? "Storage unavailable"
                : syncState}
          </div>
          <button className="text-link" type="button" onClick={() => navigate("/experiments")}>Catalog</button>
          <button className="text-link danger-link" type="button" onClick={() => setShowExitConfirm(true)}>Exit</button>
        </div>
      </header>

      <WorkspaceRestoreGate isRestoring={isRestoring}>
        <>
          <button className="tracker-mobile-toggle" type="button" onClick={() => setTrackerOpen((open) => !open)}>
            {trackerOpen ? "Hide" : "Show"} step tracker
          </button>

          <div className="workspace-grid">
        <aside className={`workspace-tracker ${trackerOpen ? "tracker-open" : ""}`}>
          <StepTracker
            steps={config.steps}
            currentStep={progress.currentStep}
            completedSteps={progress.completedSteps}
            errorStep={feedback.kind === "error" ? progress.currentStep : null}
          />
        </aside>

        <main className="workspace-main">
          {isFinished ? (
            <section className="completion-panel">
              <span className="completion-check">✓</span>
              <h2>Experiment complete</h2>
              <p>You completed all guided steps and recorded {progress.mistakes.length} mistake(s).</p>
              <button className="button button-primary" type="button" onClick={() => navigate("/experiments")}>Back to experiments</button>
            </section>
          ) : (
            <>
              <section className="canvas-panel">
                <div className="canvas-toolbar">
                  <strong>Interactive circuit canvas</strong>
                  <span>{workspaceState.activeWarnings.includes("SHORT_CIRCUIT") ? "Danger detected" : "Safe workspace"}</span>
                </div>
                <Stage width={720} height={280}>
                  <Layer>
                    <Rect x={30} y={25} width={660} height={220} fill="#f8fafc" stroke="#dbe5ef" cornerRadius={12} />
                    <Line points={[120, 210, 600, 210, 600, 70, 120, 70, 120, 210]} stroke="#94a3b8" strokeWidth={5} />
                    <Rect x={70} y={185} width={95} height={50} fill={workspaceState.components.includes("battery") ? "#2563eb" : "#e2e8f0"} stroke={hintTarget && currentStep?.stepNumber === 1 ? "#f59e0b" : "#94a3b8"} strokeWidth={3} cornerRadius={8} />
                    <Text x={82} y={205} text="BATTERY" fill="white" fontSize={13} />
                    <Rect x={300} y={185} width={95} height={50} fill={workspaceState.components.includes("resistor") ? "#0f9f68" : "#e2e8f0"} stroke={hintTarget && currentStep?.stepNumber === 1 ? "#f59e0b" : "#94a3b8"} strokeWidth={3} cornerRadius={8} />
                    <Text x={316} y={205} text="RESISTOR" fill="white" fontSize={13} />
                    <Circle x={585} y={210} radius={24} fill={workspaceState.components.includes("ammeter") ? "#7c3aed" : "#e2e8f0"} />
                    <Text x={557} y={204} text="AMMETER" fill="white" fontSize={10} />
                    <Rect x={520} y={45} width={75} height={38} fill={workspaceState.components.includes("switch") ? "#f97316" : "#e2e8f0"} stroke={hintTarget && currentStep?.stepNumber === 2 ? "#f59e0b" : "#94a3b8"} strokeWidth={3} cornerRadius={6} />
                    <Text x={532} y={57} text="SWITCH" fill="white" fontSize={12} />
                    <Rect x={260} y={45} width={100} height={38} fill={workspaceState.components.includes("voltmeter") ? "#0891b2" : "#e2e8f0"} stroke={hintTarget && currentStep?.stepNumber === 3 ? "#f59e0b" : "#94a3b8"} strokeWidth={3} cornerRadius={6} />
                    <Text x={273} y={57} text="VOLTMETER" fill="white" fontSize={12} />
                  </Layer>
                </Stage>
                <div className="component-controls">
                  {[
                    ["battery", "Battery"],
                    ["resistor", "Resistor"],
                    ["switch", "Switch"],
                    ["ammeter", "Ammeter"],
                    ["voltmeter", "Voltmeter"],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={workspaceState.components.includes(key) ? "control-active" : ""}
                      onClick={() => toggleComponent(key)}
                    >
                      {workspaceState.components.includes(key) ? "Remove" : "Add"} {label}
                    </button>
                  ))}
                  <button type="button" className={workspaceState.actions.switchClosed ? "control-active" : ""} onClick={closeSwitch}>Closed switch</button>
                  <button type="button" onClick={triggerDanger}>Test short circuit</button>
                  {workspaceState.activeWarnings.includes("SHORT_CIRCUIT") && (
                    <button type="button" onClick={clearDanger}>Clear unsafe state</button>
                  )}
                </div>
              </section>

              <section className="instruction-panel">
                <div className="instruction-copy">
                  <span>STEP {progress.currentStep} OF {config.steps.length}</span>
                  <h2>{currentStep?.title}</h2>
                  <p>{currentStep?.instruction}</p>
                  <ul>
                    {currentStep?.required.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="workspace-settings">
                  <label>
                    Topology
                    <select
                      value={workspaceState.topology}
                      onChange={(event) => {
                        setWorkspaceDirty(true);
                        setWorkspaceState((previous) => ({ ...previous, topology: event.target.value }));
                      }}
                    >
                      <option value="none">Choose topology</option>
                      <option value="series">Series</option>
                      <option value="parallel">Parallel</option>
                    </select>
                  </label>
                  <label>
                    Voltage: {workspaceState.metrics.voltage.toFixed(1)} V
                    <input
                      type="range"
                      min="0"
                      max="12"
                      step="0.1"
                      value={workspaceState.metrics.voltage}
                      onChange={(event) => {
                        setWorkspaceDirty(true);
                        setWorkspaceState((previous) => ({
                          ...previous,
                          metrics: { ...previous.metrics, voltage: Number(event.target.value) },
                        }));
                      }}
                    />
                  </label>
                </div>
                <div className={`validation-feedback ${feedback.kind}`} role="status">
                  {feedback.message}
                </div>
                <div className="instruction-actions">
                  <button className="button button-secondary" type="button" onClick={handleHint}>Hint</button>
                  <button className="button button-secondary" type="button" onClick={() => setShowResetConfirm(true)}>Restart</button>
                  <button className="button button-primary" type="button" onClick={handleValidate}>Validate step</button>
                </div>
              </section>
            </>
          )}
        </main>
      </div>
        </>
      </WorkspaceRestoreGate>

      {showWarning && (
        <div className="modal-backdrop" role="presentation">
          <div className="safety-modal" role="alertdialog" aria-modal="true" aria-labelledby="warning-title">
            <span className="warning-icon">!</span>
            <h2 id="warning-title">Safety warning</h2>
            <p>{showWarning.message}</p>
            <strong>What to correct:</strong>
            <p>{showWarning.correction}</p>
            <button className="button button-primary" type="button" onClick={() => setShowWarning(null)}>I understand</button>
          </div>
        </div>
      )}

      {showExitConfirm && (
        <div className="modal-backdrop" role="presentation">
          <div className="safety-modal" role="dialog" aria-modal="true">
            <h2>Exit this experiment?</h2>
            <p>Your progress is saved locally and any queued updates will sync when available.</p>
            <div className="modal-actions">
              <button className="button button-secondary" type="button" onClick={() => setShowExitConfirm(false)}>Continue lab</button>
              <button className="button button-primary" type="button" onClick={() => navigate("/experiments")}>Exit to catalog</button>
            </div>
          </div>
        </div>
      )}

      {showResetConfirm && (
        <div className="modal-backdrop" role="presentation">
          <div className="safety-modal" role="dialog" aria-modal="true" aria-labelledby="reset-title">
            <h2 id="reset-title">Restart this lab?</h2>
            <p>
              This resets progress on this device and removes queued updates.
              The server has no reset endpoint, so older server progress may
              still exist and can appear on another device.
            </p>
            <div className="modal-actions">
              <button className="button button-secondary" type="button" onClick={() => setShowResetConfirm(false)}>Keep progress</button>
              <button className="button button-primary" type="button" onClick={handleReset}>Restart on this device</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
