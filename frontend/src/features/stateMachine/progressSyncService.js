import api from "../../api/axios.js";

const QUEUE_KEY = "virtuallab-progress-queue";
const LOCAL_PREFIX = "virtuallab-progress:";
const saveChains = new Map();
const operationEpochs = new Map();

function getEpoch(experimentId) {
  return operationEpochs.get(experimentId) || 0;
}

function localProgressKey(experimentId) {
  return `${LOCAL_PREFIX}${experimentId}`;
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
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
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
  writeQueue(queue);
}

function removeQueuedUpdate(experimentId, revision) {
  const queue = readQueue().filter(
    (item) =>
      item.experimentId !== experimentId || item.revision !== revision,
  );
  writeQueue(queue);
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
  const latestQueued = readQueue().find(
    (item) => item.experimentId === experimentId,
  );

  if (
    getEpoch(experimentId) !== epoch ||
    latestQueued?.revision !== revision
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
  if (newestQueued?.revision !== revision) {
    return "superseded";
  }

  removeQueuedUpdate(experimentId, revision);
  const local = readLocalProgress(experimentId);
  if (local?.revision === revision) {
    local.needsRemoteReset = false;
    local.updatedAt = Date.now();
    localStorage.setItem(localProgressKey(experimentId), JSON.stringify(local));
  }

  return "synced";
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
    ) + 1;
  const update = createQueueUpdate(experimentId, progress, revision);
  const epoch = getEpoch(experimentId);

  replaceQueuedUpdate(update);
  localStorage.setItem(
    localProgressKey(experimentId),
    JSON.stringify({
      progress,
      workspaceState: progress.workspaceState,
      revision,
      updatedAt: Date.now(),
      needsRemoteReset: local?.needsRemoteReset || false,
    }),
  );

  return enqueueSerial(experimentId, () => postIfLatest(update, epoch));
}

export function resetProgressLocally(experimentId, progress, workspaceState) {
  const epoch = getEpoch(experimentId);
  operationEpochs.set(experimentId, epoch + 1);

  const queue = readQueue().filter(
    (item) => item.experimentId !== experimentId,
  );
  writeQueue(queue);

  const local = readLocalProgress(experimentId);
  const revision =
    Math.max(local?.revision || 0, queueRevision(readQueue(), experimentId)) +
    1;
  localStorage.setItem(
    localProgressKey(experimentId),
    JSON.stringify({
      progress,
      workspaceState,
      revision,
      updatedAt: Date.now(),
      needsRemoteReset: true,
    }),
  );
}

export async function loadProgress(experimentId) {
  try {
    const response = await api.get(`/progress/${experimentId}`);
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
      return enqueueSerial(update.experimentId, () =>
        postIfLatest(update, epoch),
      );
    }),
  );

  return {
    remaining: readQueue().length,
    results,
  };
}
