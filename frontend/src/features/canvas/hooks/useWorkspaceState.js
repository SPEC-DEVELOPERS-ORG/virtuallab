
import { useMemo } from "react";

const EMPTY_ARRAY = [];
const EMPTY_OBJECT = {};

const EXPERIMENT_METRICS = {
  "ohms-law": ["voltage", "current", "resistance"],
  "simple-pendulum": ["length", "angleDeg", "period"],
  "hookes-law": ["mass", "springConstant", "extension"],
};

const EXPERIMENT_WARNINGS = {
  "ohms-law": ["SHORT_CIRCUIT"],
  "simple-pendulum": ["ANGLE_TOO_LARGE"],
  "hookes-law": ["ELASTIC_LIMIT_EXCEEDED"],
};

function useWorkspaceState({
  experimentSlug,
  components = EMPTY_ARRAY,
  topology,
  metrics = EMPTY_OBJECT,
  activeWarnings = EMPTY_ARRAY,
}) {
  return useMemo(() => {
    const allowedMetrics =
      EXPERIMENT_METRICS[experimentSlug] ?? [];

    const allowedWarnings =
      EXPERIMENT_WARNINGS[experimentSlug] ?? [];

    const validComponents = components
      .map((component) => component.type)
      .filter(
        (type) =>
          typeof type === "string" && type.trim().length > 0
      );

    const validMetrics = Object.fromEntries(
      allowedMetrics
        .filter((key) => Number.isFinite(metrics[key]))
        .map((key) => [key, metrics[key]])
    );

    const validWarnings = [
      ...new Set(
        activeWarnings.filter((warning) =>
          allowedWarnings.includes(warning)
        )
      ),
    ];

    const workspaceState = {
      components: validComponents,
      metrics: validMetrics,
      activeWarnings: validWarnings,
    };

    if (
      experimentSlug === "ohms-law" &&
      topology !== undefined
    ) {
      workspaceState.topology = topology;
    }

    return workspaceState;
  }, [
    experimentSlug,
    components,
    topology,
    metrics,
    activeWarnings,
  ]);
}

export default useWorkspaceState;
