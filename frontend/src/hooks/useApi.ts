import axios from "axios";
import { useCallback, useEffect, useState } from "react";

import { errorMessage } from "../api/client";

interface ApiState<T> {
  data: T | null;
  error: string | null;
  /** The API answered 404: the page should show "not found", not "try again". */
  notFound: boolean;
  loading: boolean;
  reload: () => void;
}

/** Load data on mount and whenever deps change. Ignores answers of outdated requests. */
export function useApi<T>(load: () => Promise<T>, deps: unknown[]): ApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    setNotFound(false);
    load()
      .then((result) => alive && setData(result))
      .catch((err) => {
        if (!alive) return;
        setError(errorMessage(err));
        setNotFound(axios.isAxiosError(err) && err.response?.status === 404);
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return { data, error, notFound, loading, reload };
}
