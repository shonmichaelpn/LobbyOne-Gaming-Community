import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { fetchJson } from "@/lib/fetchJson";

type FetchState<T> = {
  input: RequestInfo | URL | null;
  reloadKey: number;
  data: T | null;
  response: Response | null;
  isLoading: boolean;
  error: Error | null;
};

export function useFetch<T>(input: RequestInfo | URL | null) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState<FetchState<T>>({
    input,
    reloadKey: 0,
    data: null,
    response: null,
    isLoading: input !== null,
    error: null,
  });

  useEffect(() => {
    if (input === null) return;

    const controller = new AbortController();
    const load = async () => {
      try {
        const { response, data } = await fetchJson<T>(input, {
          credentials: "include",
          signal: controller.signal,
        });
        if (!response.ok) {
          const message = (data as { message?: string } | null)?.message;
          throw new Error(message ?? `Request failed (${response.status})`);
        }
        if (!controller.signal.aborted) {
          setState({ input, reloadKey, data, response, isLoading: false, error: null });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setState({
            input,
            reloadKey,
            data: null,
            response: null,
            isLoading: false,
            error: error instanceof Error ? error : new Error("Request failed"),
          });
        }
      }
    };

    void load();
    return () => controller.abort();
  }, [input, reloadKey]);

  const refetch = useCallback(() => setReloadKey((key) => key + 1), []);
  const isCurrentRequest = state.input === input && state.reloadKey === reloadKey;
  const setData: Dispatch<SetStateAction<T | null>> = useCallback((action) => {
    setState((current) => {
      if (current.input !== input || current.reloadKey !== reloadKey) return current;
      const data = typeof action === "function"
        ? (action as (current: T | null) => T | null)(current.data)
        : action;
      return { ...current, data };
    });
  }, [input, reloadKey]);

  return {
    data: isCurrentRequest ? state.data : null,
    response: isCurrentRequest ? state.response : null,
    isLoading: input !== null && (!isCurrentRequest || state.isLoading),
    error: isCurrentRequest ? state.error : null,
    refetch,
    setData,
  };
}
