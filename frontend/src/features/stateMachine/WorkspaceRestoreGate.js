import { createElement } from "react";

export default function WorkspaceRestoreGate({ isRestoring, children }) {
  if (!isRestoring) return children;

  return createElement(
    "section",
    {
      className: "progress-loading",
      role: "status",
      "aria-live": "polite",
    },
    createElement("span", { className: "eyebrow" }, "RESTORING PROGRESS"),
    createElement("h2", null, "Getting your lab ready"),
    createElement(
      "p",
      null,
      "Your saved steps and workspace will appear here shortly.",
    ),
  );
}
