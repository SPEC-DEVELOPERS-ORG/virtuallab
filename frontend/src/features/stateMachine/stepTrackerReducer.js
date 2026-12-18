
export const initialStepState = {
    currentStep: 1,
    completedSteps: [],
    mistakes: [],
    hintsUsed: 0,
    elapsedSeconds: 0,
};

export function stepTrackerReducer(state, action) {
    switch (action.type) {
        case "VALIDATION_SUCCESS": {
            // Only allow the current step to be completed
            if (action.stepNumber !== state.currentStep) {
                return state;
            }

            // Do not complete the same step twice
            if (state.completedSteps.includes(action.stepNumber)) {
                return state;
            }

            const completedSteps = [
                ...state.completedSteps,
                action.stepNumber,
            ];

            return {
                ...state,
                completedSteps,
                currentStep: state.currentStep + 1,
            };
        }

        case "RESET_PROGRESS":
            return initialStepState;
        case "LOAD_PROGRESS":
            return {
                ...initialStepState,
                ...action.progress,
                completedSteps: action.progress.completedSteps || [],
                mistakes: action.progress.mistakes || [],
                elapsedSeconds:
                    action.progress.elapsedSeconds ??
                    action.progress.timeSpentSeconds ??
                    0,
            };
        case "RECORD_MISTAKE":
            return {
                ...state,
                mistakes: [...state.mistakes, action.mistake],
            };
        case "USE_HINT":
            return { ...state, hintsUsed: state.hintsUsed + 1 };
        case "TICK":
            return { ...state, elapsedSeconds: state.elapsedSeconds + 1 };

        default:
            return state;
    }
}
