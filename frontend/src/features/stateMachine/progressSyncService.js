import api from "../../api/axios.js";

const QUEUE_KEY = "virtuallab-progress-queue";
const LOCAL_PREFIX = "virtuallab-progress:";
const saveChains = new Map();
const operationEpochs = new Map();
const latestRevisions = new Map();

function getEpoch(experimentId) {
  return operationEpochs.get(experimentId) || 0;
}

function getLatestRevision(experimentId) {
  const local = readLocalProgress(experimentId);
  const queued = readQueue().find((item) => item.experimentId === experimentId);
  return Math.max(
    latestRevisions.get(experimentId) || 0,
    local?.revision || 0,
    queued?.revision || 0,
  );
}

function safeSetItem(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function localProgressKey(experimentId) {
  return `${LOCAL_PREFIX}${experimentId}`;
}

export function progressSnapshotSignature(experimentId, progress) {
  return JSON.stringify({ experimentId, progress });
}

export function getLatestProgressRevision(experimentId) {
  return getLatestRevision(experimentId);
}

export function createProgressSaveTracker() {
  let latestAttemptId = 0;
  let inFlight = null;
  let lastSavedSignature = null;
  let lastSavedRevision = 0;

  return {
    begin(signature) {
      if (
        inFlight?.signature === signature ||
        (!inFlight && signature === lastSavedSignature)
      ) {
        return null;
      }

      const attempt = { id: ++latestAttemptId, signature, revision: 0 };
      lastSavedSignature = null;
      inFlight = attempt;
      return attempt;
    },
    setRevision(attempt, revision) {
      attempt.revision = revision;
    },
    complete(attempt, result) {
      if (inFlight?.id === attempt.id) inFlight = null;
      if (
        latestAttemptId !== attempt.id ||
        (result === "synced" && attempt.revision < lastSavedRevision)
      ) {
        return false;
      }
      if (result === "synced") {
        lastSavedSignature = attempt.signature;
        lastSavedRevision = attempt.revision;
      }
      return true;
    },
    markSaved(signature, revision, expectedAttemptId) {
      if (
        latestAttemptId !== expectedAttemptId ||
        revision < lastSavedRevision ||
        (inFlight && revision < inFlight.revision)
      ) {
        return false;
      }
      lastSavedSignature = signature;
      lastSavedRevision = revision;
      return true;
    },
    isLatest(attempt) {
      return latestAttemptId === attempt.id;
    },
    getLatestAttemptId() {
      return latestAttemptId;
    },
    reset() {
      latestAttemptId += 1;
      inFlight = null;
      lastSavedSignature = null;
      lastSavedRevision = 0;
    },
  };
}

function readLocalProgress(experimentId) {
  try {
    const stored = localStorage.getItem(localProgressKey(experimentId));
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function writeQueue(queue) {
  return safeSetItem(QUEUE_KEY, JSON.stringify(queue));
}

function queueRevision(queue, experimentId) {
  return queue.find((item) => item.experimentId === experimentId)?.revision || 0;
}

function createQueueUpdate(experimentId, progress, revision) {
  return {
    id: `${experimentId}-${revision}`,
    experimentId,
    revision,
    progress,
  };
}

function replaceQueuedUpdate(update) {
  const queue = readQueue().filter(
    (item) => item.experimentId !== update.experimentId,
  );
  queue.push(update);
  return writeQueue(queue);
}

function removeQueuedUpdate(experimentId, revision) {
  const queue = readQueue().filter(
    (item) =>
      item.experimentId !== experimentId || item.revision !== revision,
  );
  return writeQueue(queue);
}

function enqueueSerial(experimentId, operation) {
  const previous = saveChains.get(experimentId) || Promise.resolve();
  const pending = previous.catch(() => {}).then(operation);
  const tracked = pending.then(
    () => {
      if (saveChains.get(experimentId) === tracked) {
        saveChains.delete(experimentId);
      }
    },
    () => {
      if (saveChains.get(experimentId) === tracked) {
        saveChains.delete(experimentId);
      }
    },
  );
  saveChains.set(experimentId, tracked);
  return pending;
}

async function postIfLatest(update, epoch) {
  const { experimentId, revision, progress } = update;

  if (
    getEpoch(experimentId) !== epoch ||
    getLatestRevision(experimentId) !== revision
  ) {
    return "superseded";
  }

  try {
    await api.post(`/progress/${experimentId}`, progress);
  } catch {
    return getEpoch(experimentId) === epoch
      ? "offline"
      : "superseded";
  }

  if (getEpoch(experimentId) !== epoch) {
    return "superseded";
  }

  const newestQueued = readQueue().find(
    (item) => item.experimentId === experimentId,
  );
  if (
    getEpoch(experimentId) !== epoch ||
    getLatestRevision(experimentId) !== revision ||
    (newestQueued && newestQueued.revision !== revision)
  ) {
    return "superseded";
  }

  const queueRemoved = removeQueuedUpdate(experimentId, revision);
  const local = readLocalProgress(experimentId);
  let localUpdated = true;
  if (local?.revision === revision) {
    local.needsRemoteReset = false;
    local.updatedAt = Date.now();
    localUpdated = safeSetItem(
      localProgressKey(experimentId),
      JSON.stringify(local),
    );
  }

  return queueRemoved && localUpdated ? "synced" : "storage-error";
}

export function readQueue() {
  try {
    const queue = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
    return Array.isArray(queue) ? queue : [];
  } catch {
    return [];
  }
}

export function hasQueuedProgress(experimentId) {
  return readQueue().some((item) => item.experimentId === experimentId);
}

export function hasPendingRemoteReset(experimentId) {
  return Boolean(readLocalProgress(experimentId)?.needsRemoteReset);
}

export function selectRestoredProgress(local, backend, hasQueuedUpdate = false) {
  if (
    local &&
    (local.needsRemoteReset ||
      hasQueuedUpdate ||
      !backend ||
      toTimestamp(local.updatedAt) >= toTimestamp(backend.updatedAt))
  ) {
    return { source: "local", value: local };
  }

  if (backend) {
    return { source: "backend", value: backend };
  }

  return { source: "empty", value: null };
}

function toTimestamp(value) {
  if (typeof value === "number") return value;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function saveProgress(experimentId, progress) {
  const queue = readQueue();
  const local = readLocalProgress(experimentId);
  const revision =
    Math.max(
      local?.revision || 0,
      queueRevision(queue, experimentId),
      latestRevisions.get(experimentId) || 0,
    ) + 1;
  const update = createQueueUpdate(experimentId, progress, revision);
  const epoch = getEpoch(experimentId);

  latestRevisions.set(experimentId, revision);
  const queueSaved = replaceQueuedUpdate(update);
  const localSaved = safeSetItem(
    localProgressKey(experimentId),
    JSON.stringify({
      progress,
      workspaceState: progress.workspaceState,
      revision,
      updatedAt: Date.now(),
      needsRemoteReset: local?.needsRemoteReset || false,
    }),
  );

  return enqueueSerial(experimentId, () => postIfLatest(update, epoch)).then(
    (result) =>
      (result === "offline" || result === "synced") &&
      (!queueSaved || !localSaved)
        ? "storage-error"
        : result,
  );
}

export function resetProgressLocally(experimentId, progress, workspaceState) {
  const epoch = getEpoch(experimentId);
  operationEpochs.set(experimentId, epoch + 1);

  const queue = readQueue().filter(
    (item) => item.experimentId !== experimentId,
  );
  const local = readLocalProgress(experimentId);
  const revision =
    Math.max(
      local?.revision || 0,
      queueRevision(readQueue(), experimentId),
      latestRevisions.get(experimentId) || 0,
    ) + 1;
  latestRevisions.set(experimentId, revision);
  const resetQueueSaved = writeQueue(queue);
  const resetRecordSaved = safeSetItem(
    localProgressKey(experimentId),
    JSON.stringify({
      progress,
      workspaceState,
      revision,
      updatedAt: Date.now(),
      needsRemoteReset: true,
    }),
  );
  return resetQueueSaved && resetRecordSaved;
}

export async function loadProgress(experimentId) {
  try {
    const response = await api.get(`/progress/${experimentId}`, {
      timeout: 8000,
    });
    return response.data?.data || response.data || null;
  } catch {
    return null;
  }
}

export async function retryQueuedProgress() {
  const queued = readQueue();
  const results = await Promise.all(
    queued.map((update) => {
      const epoch = getEpoch(update.experimentId);
      return enqueueSerial(update.experimentId, async () => ({
        experimentId: update.experimentId,
        revision: update.revision,
        progress: update.progress,
        result: await postIfLatest(update, epoch),
      }));
    }),
  );

  return {
    remaining: readQueue().length,
    results,
  };
}
