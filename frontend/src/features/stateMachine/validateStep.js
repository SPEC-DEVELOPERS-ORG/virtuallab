export function validateStep(step, workspaceState) {
    const rule = step.validationRule;

    // 1. Check unsafe or forbidden states first
    const forbiddenState = rule.forbiddenStates?.find((state) =>
        workspaceState.activeWarnings?.includes(state)
    );

    if (forbiddenState) {
        return {
            valid: false,
            code: forbiddenState,
            message: `Unsafe condition detected: ${forbiddenState}`,
            missingRequirements: [],
            warningSeverity: "danger",
        };
    }

    // 2. Check required components
    const missingComponents = rule.requiredComponents?.filter(
        (component) => !workspaceState.components.includes(component)
    );

    if (missingComponents?.length > 0) {
        return {
            valid: false,
            code: "MISSING_COMPONENTS",
            message: `Missing required components: ${missingComponents.join(", ")}`,
            missingRequirements: missingComponents,
            warningSeverity: "warning",
        };
    }

    const missingActions = rule.requiredActions?.filter(
        (action) => workspaceState.actions?.[action] !== true
    );

    if (missingActions?.length > 0) {
        return {
            valid: false,
            code: "REQUIRED_ACTION_MISSING",
            message: `Required action missing: ${missingActions.join(", ")}`,
            missingRequirements: missingActions,
            warningSeverity: "warning",
        };
    }

    // 3. Check expected topology, if the rule defines one
    if (
        rule.expectedTopology &&
        workspaceState.topology !== rule.expectedTopology
    ) {
        return {
            valid: false,
            code: "INCORRECT_TOPOLOGY",
            message: "The experiment setup is not correct yet.",
            missingRequirements: [rule.expectedTopology],
            warningSeverity: "warning",
        };
    }

    // 4. Check target measurements within their allowed tolerances
    for (const [metric, target] of Object.entries(rule.targetMetrics || {})) {
        const actualValue = workspaceState.metrics?.[metric];

        if (
            typeof actualValue !== "number" ||
            Math.abs(actualValue - target.value) > target.tolerance
        ) {
            return {
                valid: false,
                code: "METRIC_OUT_OF_RANGE",
                message: `${metric} is not within the expected range.`,
            };
        }
    }

    // All validation checks passed
    return {
        valid: true,
        code: "VALIDATION_SUCCESS",
        message: "Great! You completed this step.",
    };
}