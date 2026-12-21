import { useContext } from "react";
import { StudentProgressContext } from "./student-progress-context.js";

export function useStudentProgress() {
  const context = useContext(StudentProgressContext);

  if (!context) {
    throw new Error(
      "useStudentProgress must be used within a StudentProgressProvider.",
    );
  }

  return context;
}