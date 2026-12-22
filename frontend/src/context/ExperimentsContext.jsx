import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchExperiments } from "../api/experiments.js";
import { ExperimentsContext } from "./experiments-context.js";

export function ExperimentsProvider({ children }) {
  const [experiments, setExperiments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const retry = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      setExperiments(await fetchExperiments());
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          requestError.message ||
          "Unable to load experiments. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchExperiments()
      .then((result) => {
        if (active) setExperiments(result);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.error?.message ||
              requestError.message ||
              "Unable to load experiments. Check your connection and try again.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({ experiments, loading, error, retry }),
    [experiments, loading, error, retry],
  );

  return (
    <ExperimentsContext.Provider value={value}>
      {children}
    </ExperimentsContext.Provider>
  );
}
