import test from "node:test";
import assert from "node:assert/strict";
import api from "../../api/axios.js";
import {
  hasPendingRemoteReset,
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
