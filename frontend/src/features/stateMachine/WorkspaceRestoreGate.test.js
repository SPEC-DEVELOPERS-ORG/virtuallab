import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import WorkspaceRestoreGate from "./WorkspaceRestoreGate.js";

test("hides workspace controls while saved progress is restoring", () => {
  const markup = renderToStaticMarkup(
    createElement(
      WorkspaceRestoreGate,
      { isRestoring: true },
      createElement("button", null, "Validate step"),
    ),
  );

  assert.match(markup, /Getting your lab ready/);
  assert.doesNotMatch(markup, /Validate step/);
  assert.match(markup, /role="status"/);
});

test("shows workspace controls after restoration completes", () => {
  const markup = renderToStaticMarkup(
    createElement(
      WorkspaceRestoreGate,
      { isRestoring: false },
      createElement("button", null, "Validate step"),
    ),
  );

  assert.match(markup, /Validate step/);
  assert.doesNotMatch(markup, /Getting your lab ready/);
});
