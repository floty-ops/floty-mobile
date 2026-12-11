import {useCallback, useEffect, useRef, useState} from 'react';
import {AppState} from 'react-native';
import {errorMessage} from '../services/api.service';
import {useIsFocused} from '../navigation/NavigationContext';

export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/**
 * Runs `callback` every `intervalMs` while the app is in the foreground and the screen is the
 * visible one, and once when it returns to the foreground (the web app does the same with
 * document.visibilityState).
 */
export function usePolling(callback: () => void, intervalMs: number, enabledProp = true) {
  const saved = useRef(callback);
  saved.current = callback;
  const focused = useIsFocused();
  const enabled = enabledProp && focused;
  const wasPaused = useRef(false);

  useEffect(() => {
    if (!enabled) {
      wasPaused.current = true;
      return;
    }
    // Returning to a screen (e.g. back from a detail) refreshes it straight away.
    if (wasPaused.current) {
      wasPaused.current = false;
      saved.current();
    }
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (!timer) timer = setInterval(() => saved.current(), intervalMs);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    if (AppState.currentState === 'active') start();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        saved.current();
        start();
      } else {
        stop();
      }
    });
    return () => {
      stop();
      subscription.remove();
    };
  }, [intervalMs, enabled]);
}

/** Loads a single resource with loading / refreshing / error state. */
export function useResource<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const requestId = useRef(0);

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
    const id = ++requestId.current;
    if (mode === 'initial') setLoading(true);
    if (mode === 'refresh') setRefreshing(true);
    try {
      const result = await loaderRef.current();
      if (id !== requestId.current) return;
      setData(result);
      setError(null);
    } catch (err) {
      if (id !== requestId.current) return;
      // A failed background refresh keeps the data already on screen.
      if (mode !== 'silent') setError(errorMessage(err));
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    load('initial');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return {
    data,
    setData,
    loading,
    refreshing,
    error,
    reload: () => load('initial'),
    refresh: () => load('refresh'),
    silentRefresh: () => load('silent'),
  };
}

export interface Page<T> {
  items: T[];
  total: number;
}

/**
 * Infinite-scroll list over a page/limit API. Mobile adaptation of the web app's numbered
 * pagination: pages are appended as the user scrolls; filters reset to page 1.
 */
export function usePagedQuery<T>(
  fetchPage: (page: number, limit: number) => Promise<Page<T>>,
  deps: unknown[],
  limit = 20,
) {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fetchRef = useRef(fetchPage);
  fetchRef.current = fetchPage;
  const requestId = useRef(0);

  const loadFirst = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent') => {
      const id = ++requestId.current;
      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      try {
        const result = await fetchRef.current(1, mode === 'silent' ? Math.max(limit, items.length) : limit);
        if (id !== requestId.current) return;
        setItems(result.items);
        setTotal(result.total);
        setPage(mode === 'silent' ? Math.max(1, Math.ceil(result.items.length / limit)) : 1);
        setError(null);
      } catch (err) {
        if (id !== requestId.current) return;
        if (mode !== 'silent') setError(errorMessage(err));
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    // items.length only sizes silent refreshes; it must not retrigger loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [limit],
  );

  useEffect(() => {
    loadFirst('initial');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const hasMore = items.length < total;

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || refreshing || !hasMore) return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const result = await fetchRef.current(page + 1, limit);
      if (id !== requestId.current) return;
      setItems(current => {
        const merged = [...current, ...result.items];
        return merged;
      });
      setTotal(result.total);
      setPage(page + 1);
    } catch {
      // Keep what is loaded; the user can scroll again to retry.
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, limit, loading, loadingMore, page, refreshing]);

  return {
    items,
    setItems,
    total,
    loading,
    refreshing,
    loadingMore,
    error,
    hasMore,
    loadMore,
    reload: () => loadFirst('initial'),
    refresh: () => loadFirst('refresh'),
    silentRefresh: () => loadFirst('silent'),
  };
}
