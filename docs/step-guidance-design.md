
# VirtualLab Step Guidance & Validation Design

**Project:** VirtualLab — Physics Virtual Laboratory
**Feature Owner:** Tamirat Megersa
**Role:** Frontend Dev 3
**Status:** Initial Design
**Version:** 1.0

## 1. Purpose

The Step Guidance and Validation system guides students through physics experiments in a structured, interactive way.

Students must complete the current experiment step before moving to the next one. The system evaluates the student's workspace, provides feedback for incorrect actions, displays safety warnings when necessary, and offers hints when the student needs help.

The goal is to support learning through experimentation instead of allowing students to skip directly to the final answer.

## 2. Main Responsibilities

The system is responsible for:

- Displaying the current experiment step and its instructions.
- Showing completed, active, and locked steps.
- Preventing students from skipping unfinished steps.
- Validating workspace state against the current step's rules.
- Unlocking the next step when the current step is successfully completed.
- Displaying hints and demonstration guidance.
- Showing safe and understandable warning messages.
- Tracking mistakes and hint usage.
- Communicating step progress to the application and backend.

## 3. Step Tracker States

Each step in the experiment has one of the following interface states:

| State | Meaning |
|---|---|
| Locked | The student cannot start this step yet. |
| Current | The student is allowed to work on this step. |
| Completed | The student has successfully satisfied the step's validation rules. |

The first step becomes current when the experiment begins.

Future steps remain locked until the previous step is completed.

When a student completes the current step, the system marks it as completed and unlocks the next step.

## 4. Guided State Machine

The state machine controls the student's progress through the experiment.

### Main flow

1. Load the experiment and its ordered steps.
2. Initialize the first step as current.
3. Display instructions for the current step.
4. Receive the latest workspace state from the interactive canvas.
5. Evaluate the current step's validation rules.
6. If the rules are satisfied, mark the step completed.
7. Unlock the next step and show a success message.
8. If the rules are not satisfied, keep the current step active and provide feedback.
9. Continue until all steps are completed.

### Important rules

- Students cannot skip locked steps.
- Only the current step can be completed through normal interaction.
- A failed validation must not unlock the next step.
- A completed step must not be accidentally reset by an unrelated workspace update.
- The experiment cannot be marked fully completed while required steps remain unfinished.

## 5. Workspace Validation

Validation evaluates the current workspace state against the requirements of the active experiment step.

The workspace may contain information such as:

- Component positions and connections.
- Circuit configuration.
- Selected measurements.
- Adjustable experiment parameters.
- Current simulation values.
- Relevant safety conditions.

Each step may define one or more validation requirements.

The validation engine should return a clear result that indicates:

- Whether the current step is valid.
- Which requirement failed, if any.
- Whether the workspace contains an unsafe condition.
- Whether the step can be completed.

Numeric validation should support tolerance ranges where exact equality is not appropriate for physical measurements.

The specific validation schema and rule identifiers must remain consistent with the shared experiment JSON contract agreed upon by the frontend and backend developers.

## 6. Demo and Hint Mode

Students may request help when they do not understand how to complete a step.

The system should:

1. Allow the student to request a hint.
2. Display a short explanation or visual cue.
3. Help the student understand the required action without automatically completing the step.
4. Allow the student to return to the workspace and try again.
5. Increment the hint usage counter when a hint is actually used.

Hints should encourage learning rather than bypass the experiment.

## 7. Safety Warnings and Feedback

The system should display clear warning messages when unsafe or invalid experiment configurations are detected.

Examples include:

- Short circuit in an Ohm's Law circuit.
- Spring stretched beyond its permitted elastic limit.
- Invalid experiment configuration.
- Incorrect measurement or component arrangement.

Warnings should explain:

- What went wrong.
- Why the configuration is unsafe or incorrect.
- What the student should do next.

Warnings should use understandable language and should not rely only on color to communicate danger.

Unsafe states must not be treated as successful step completion.

## 8. Progress and Event Tracking

The system should maintain information needed to track experiment progress, including:

- Current step.
- Completed steps.
- Mistake events.
- Hint usage.
- Time spent on the experiment.

Progress updates should be communicated through the agreed frontend/backend interface.

The state machine should keep its local interaction state separate from backend persistence so that validation and UI feedback can work independently of network requests.

## 9. Error Handling

The system should handle common situations safely:

- Missing experiment steps.
- Invalid or incomplete workspace state.
- Failed validation.
- Unexpected canvas updates.
- Backend progress synchronization failure.
- Repeated hint requests.
- Attempted access to locked steps.

An error should not cause the student to lose completed progress or unlock steps incorrectly.

## 10. Test Scenarios

| Test | Expected Result |
|---|---|
| Start a new experiment | First step is current; later steps are locked. |
| Click a future locked step | Student cannot advance. |
| Submit an incomplete workspace | Current step remains active. |
| Submit a valid workspace | Current step completes and next step unlocks. |
| Request a hint | Guidance is shown and hint usage is recorded. |
| Trigger an unsafe circuit | Safety warning is shown; step is not completed. |
| Trigger spring overload | Warning is shown and unsafe completion is prevented. |
| Complete all required steps | Experiment reaches completed state. |
| Encounter a network error | Local interaction remains usable; sync failure is handled. |
| Reload saved progress | Previously completed steps are restored according to saved progress. |

## 11. Integration Requirements

The guided state machine depends on:

- Experiment step definitions and validation rules.
- A workspace state snapshot supplied by the interactive canvas.
- Agreed validation result formats.
- A progress persistence API.
- Shared event definitions for mistakes and hint usage.

The frontend state machine should be designed as a reusable feature so that the Ohm's Law, Simple Pendulum, and Hooke's Law experiments can use the same step guidance framework.

## 12. Future Implementation Plan

The implementation will be developed in stages:

1. Define the shared experiment step and validation contract.
2. Implement the guided state machine and step progression.
3. Build the Step-Tracker Sidebar.
4. Implement workspace rule validation.
5. Add Demo/Hint guidance.
6. Add safety warning modals.
7. Track mistakes, hints, and experiment progress.
8. Integrate with backend progress persistence.
9. Test the guided workflow across the three physics experiments.

---

**Author:** Tamirat Megersa
**Team:** Nexbuild — SPEC Developers Org
