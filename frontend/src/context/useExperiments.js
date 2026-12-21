import { useContext } from "react";
import { ExperimentsContext } from "./experiments-context.js";

export function useExperiments() {
  const context = useContext(ExperimentsContext);
  if (!context) {
    throw new Error("useExperiments must be used within an ExperimentsProvider.");
  }
  return context;
}
