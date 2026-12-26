import test from "node:test";
import assert from "node:assert/strict";
import api from "../../api/axios.js";
import {
  createProgressSaveTracker,
  hasPendingRemoteReset,
  progressSnapshotSignature,
  readQueue,
  resetProgressLocally,
  retryQueuedProgress,
  saveProgress,
  selectRestoredProgress,
} from "./progressSyncService.js";

function createStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
    clear() {
      values.clear();
    },
  };
}

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function nextTurn() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

test("progress snapshot signatures only change when experiment progress changes", () => {
  const first = {
    currentStep: 1,
    completedSteps: [],
    workspaceState: { components: ["battery"] },
  };
  const unchanged = {
    currentStep: 1,
    completedSteps: [],
    workspaceState: { components: ["battery"] },
  };
  const changed = {
    ...first,
    workspaceState: { components: ["battery", "resistor"] },
  };

  assert.equal(
    progressSnapshotSignature("ohms-law", first),
    progressSnapshotSignature("ohms-law", unchanged),
  );
  assert.notEqual(
    progressSnapshotSignature("ohms-law", first),
    progressSnapshotSignature("ohms-law", changed),
  );
  assert.notEqual(
    progressSnapshotSignature("ohms-law", first),
    progressSnapshotSignature("simple-pendulum", first),
  );
});

test("successful progress snapshots are deduplicated", () => {
  const tracker = createProgressSaveTracker();
  const attempt = tracker.begin("snapshot-a");

  assert.ok(attempt);
  assert.equal(tracker.begin("snapshot-a"), null);
  assert.equal(tracker.complete(attempt, "synced"), true);
  assert.equal(tracker.begin("snapshot-a"), null);
});

test("failed progress snapshots can be retried unchanged", () => {
  const tracker = createProgressSaveTracker();
  const firstAttempt = tracker.begin("snapshot-a");

  assert.equal(tracker.complete(firstAttempt, "offline"), true);
  assert.ok(tracker.begin("snapshot-a"));
});

test("an older failed save cannot block a newer snapshot", () => {
  const tracker = createProgressSaveTracker();
  const olderAttempt = tracker.begin("snapshot-a");
  const newerAttempt = tracker.begin("snapshot-b");

  assert.equal(tracker.complete(olderAttempt, "offline"), false);
  assert.equal(tracker.begin("snapshot-b"), null);
  assert.equal(tracker.complete(newerAttempt, "synced"), true);
  assert.equal(tracker.begin("snapshot-b"), null);
});

test("a previous snapshot can be saved again after a newer attempt begins", () => {
  const tracker = createProgressSaveTracker();
  const firstAttempt = tracker.begin("snapshot-a");
  assert.equal(tracker.complete(firstAttempt, "synced"), true);

  const newerAttempt = tracker.begin("snapshot-b");
  const revertedAttempt = tracker.begin("snapshot-a");
  assert.ok(revertedAttempt);
  assert.equal(tracker.complete(newerAttempt, "offline"), false);
  assert.equal(tracker.complete(revertedAttempt, "synced"), true);
});

test("an older queued retry cannot replace a newer saved snapshot", () => {
  const tracker = createProgressSaveTracker();
  const olderAttempt = tracker.begin("older-snapshot");
  tracker.setRevision(olderAttempt, 1);
  assert.equal(tracker.complete(olderAttempt, "synced"), true);

  const newerAttempt = tracker.begin("newer-snapshot");
  tracker.setRevision(newerAttempt, 2);
  assert.equal(tracker.complete(newerAttempt, "synced"), true);

  assert.equal(
    tracker.markSaved("older-snapshot", 1, newerAttempt.id),
    false,
  );
  assert.equal(tracker.begin("newer-snapshot"), null);
  assert.ok(tracker.begin("older-snapshot"));
});

test("an older queue completion cannot replace a newer in-flight attempt", () => {
  const tracker = createProgressSaveTracker();
  const newerAttempt = tracker.begin("newer-snapshot");
  tracker.setRevision(newerAttempt, 2);

  assert.equal(
    tracker.markSaved("older-snapshot", 1, newerAttempt.id),
    false,
  );
  assert.equal(tracker.complete(newerAttempt, "offline"), true);
  assert.ok(tracker.begin("newer-snapshot"));
});

test("reset invalidates stale tracker completions and retry marks", () => {
  const tracker = createProgressSaveTracker();
  const attempt = tracker.begin("pending-snapshot");
  tracker.setRevision(attempt, 1);
  tracker.reset();

  assert.equal(tracker.complete(attempt, "synced"), false);
  assert.equal(tracker.markSaved("pending-snapshot", 1, attempt.id), false);
  assert.ok(tracker.begin("pending-snapshot"));
});

test("offline queued progress retries and clears after a successful POST", async () => {
  globalThis.localStorage = createStorage();
  const originalPost = api.post;
  const requests = [];
  api.post = async (url, progress) => {
    requests.push({ url, progress });
    if (requests.length === 1) throw new Error("offline");
    return { data: {} };
  };

  try {
    const progress = { currentStep: 2, completedSteps: [1] };
    assert.equal(await saveProgress("queue-retry-test", progress), "offline");
    assert.equal(readQueue().length, 1);

    const retry = await retryQueuedProgress();
    assert.deepEqual(retry.results, [{
      experimentId: "queue-retry-test",
      revision: 1,
      progress,
      result: "synced",
    }]);
    assert.equal(retry.remaining, 0);
    assert.deepEqual(requests.map(({ progress: request }) => request), [
      progress,
      progress,
    ]);
  } finally {
    api.post = originalPost;
  }
});

test("a successful newer save removes stale queued progress", async () => {
  globalThis.localStorage = createStorage();
  const originalPost = api.post;
  const requests = [];
  api.post = async (url, progress) => {
    requests.push({ url, progress });
    if (requests.length === 1) throw new Error("offline");
    return { data: {} };
  };

  try {
    const oldProgress = { currentStep: 2, completedSteps: [1] };
    const newProgress = { currentStep: 3, completedSteps: [1, 2] };
    assert.equal(await saveProgress("queue-test", oldProgress), "offline");
    assert.equal(readQueue()[0].progress.currentStep, 2);

    assert.equal(await saveProgress("queue-test", newProgress), "synced");
    assert.deepEqual(requests.map((request) => request.progress), [
      oldProgress,
      newProgress,
    ]);
    assert.equal((await retryQueuedProgress()).remaining, 0);
    assert.equal(requests.length, 2);
    assert.deepEqual(readQueue(), []);
  } finally {
    api.post = originalPost;
  }
});

test("progress POSTs for one experiment are serialized in call order", async () => {
  globalThis.localStorage = createStorage();
  const originalPost = api.post;
  const firstRequest = createDeferred();
  const requests = [];
  let activeRequests = 0;
  let maxActiveRequests = 0;
  api.post = (url, progress) => {
    requests.push(progress);
    activeRequests += 1;
    maxActiveRequests = Math.max(maxActiveRequests, activeRequests);
    if (requests.length === 1) {
      return firstRequest.promise.finally(() => {
        activeRequests -= 1;
      });
    }
    activeRequests -= 1;
    return Promise.resolve({ data: {} });
  };

  try {
    const older = saveProgress("serial-test", { currentStep: 2 });
    await nextTurn();
    const newer = saveProgress("serial-test", { currentStep: 3 });
    await nextTurn();
    assert.equal(requests.length, 1);
    assert.equal(maxActiveRequests, 1);

    firstRequest.resolve({ data: {} });
    await Promise.all([older, newer]);
    assert.equal(requests.length, 2);
    assert.equal(requests[1].currentStep, 3);
    assert.equal(maxActiveRequests, 1);
    assert.deepEqual(readQueue(), []);
  } finally {
    api.post = originalPost;
  }
});

test("reset invalidates in-flight local saves and records its server limitation", async () => {
  globalThis.localStorage = createStorage();
  const originalPost = api.post;
  const request = createDeferred();
  api.post = () => request.promise;

  try {
    const saving = saveProgress("reset-test", { currentStep: 2 });
    await nextTurn();
    const resetWorkspace = { components: [], activeWarnings: [] };
    const resetProgress = {
      status: "not_started",
      currentStep: 1,
      completedSteps: [],
      mistakes: [],
      hintsUsed: 0,
      timeSpentSeconds: 0,
    };
    resetProgressLocally("reset-test", resetProgress, resetWorkspace);

    request.resolve({ data: {} });
    assert.equal(await saving, "superseded");
    assert.deepEqual(readQueue(), []);
    assert.equal(hasPendingRemoteReset("reset-test"), true);

    const local = {
      needsRemoteReset: true,
      updatedAt: Date.now(),
      progress: resetProgress,
    };
    const backend = {
      updatedAt: new Date(Date.now() + 60_000).toISOString(),
      currentStep: 4,
      completedSteps: [1, 2, 3],
    };
    assert.equal(
      selectRestoredProgress(local, backend).source,
      "local",
    );
  } finally {
    api.post = originalPost;
  }
});

test("storage write failures do not throw or report persistence success", async () => {
  const originalStorage = globalThis.localStorage;
  const originalPost = api.post;
  globalThis.localStorage = {
    getItem() {
      return null;
    },
    setItem() {
      throw new Error("storage unavailable");
    },
  };
  let shouldFailRequest = true;
  api.post = async () => {
    if (shouldFailRequest) throw new Error("backend unavailable");
    return { data: {} };
  };

  try {
    assert.equal(
      await saveProgress("storage-test", { currentStep: 2 }),
      "storage-error",
    );
    shouldFailRequest = false;
    assert.equal(
      await saveProgress("storage-test-online", { currentStep: 2 }),
      "storage-error",
    );
    assert.equal(
      resetProgressLocally(
        "storage-test",
        { currentStep: 1, completedSteps: [] },
        { components: [] },
      ),
      false,
    );
  } finally {
    try {
      globalThis.localStorage = originalStorage;
    } finally {
      api.post = originalPost;
    }
  }
});

test("an older on-disk queue revision does not supersede a newer save when writes fail", async () => {
  const originalStorage = globalThis.localStorage;
  const originalPost = api.post;
  const experimentId = "older-queue-storage-failure-test";
  const progress = { currentStep: 3, completedSteps: [1, 2] };
  let postCount = 0;
  globalThis.localStorage = {
    getItem(key) {
      if (key === "virtuallab-progress-queue") {
        return JSON.stringify([{
          id: `${experimentId}-1`,
          experimentId,
          revision: 1,
          progress: { currentStep: 2, completedSteps: [1] },
        }]);
      }
      return null;
    },
    setItem() {
      throw new Error("storage unavailable");
    },
  };
  api.post = async () => {
    postCount += 1;
    return { data: {} };
  };

  try {
    const result = await saveProgress(experimentId, progress);

    assert.equal(result, "storage-error");
    assert.notEqual(result, "superseded");
    assert.equal(postCount, 1);
  } finally {
    try {
      globalThis.localStorage = originalStorage;
    } finally {
      api.post = originalPost;
    }
  }
});
