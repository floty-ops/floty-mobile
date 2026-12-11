import React, {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {BackHandler} from 'react-native';
import type {RouteName, RouteParams} from './types';

export interface Route<N extends RouteName = RouteName> {
  key: string;
  name: N;
  params: RouteParams[N];
}

type ParamArgs<N extends RouteName> = RouteParams[N] extends undefined ? [params?: undefined] : [params: RouteParams[N]];

export interface Navigation {
  stack: Route[];
  current: Route;
  canGoBack: boolean;
  /** Push a screen on top of the current one (list -> detail). */
  navigate: <N extends RouteName>(name: N, ...params: ParamArgs<N>) => void;
  /** Replace the current screen (e.g. create form -> created item's detail). */
  replace: <N extends RouteName>(name: N, ...params: ParamArgs<N>) => void;
  /** Start a new stack at a top-level screen (drawer / tab selection). */
  reset: <N extends RouteName>(name: N, ...params: ParamArgs<N>) => void;
  goBack: () => void;
}

const NavigationContext = createContext<Navigation | null>(null);
let keySeed = 0;
const makeRoute = <N extends RouteName>(name: N, params: RouteParams[N]): Route => ({
  key: `${name}-${++keySeed}`,
  name,
  params,
});

/**
 * A small stack navigator. It keeps the app free of extra native navigation dependencies
 * (no dev-client rebuild needed) while giving real back-stack behaviour, including the
 * Android hardware back button: pop the stack, then return to the home screen, then exit.
 */
export function NavigationProvider({homeRoute, children}: {homeRoute: RouteName; children: React.ReactNode}) {
  const [stack, setStack] = useState<Route[]>(() => [makeRoute(homeRoute, undefined as never)]);
  const stackRef = useRef(stack);
  stackRef.current = stack;

  // Role changes (e.g. after login as a different user) restart at that role's home.
  useEffect(() => {
    setStack([makeRoute(homeRoute, undefined as never)]);
  }, [homeRoute]);

  const navigate = useCallback((name: RouteName, params?: any) => {
    setStack(current => [...current, makeRoute(name, params)]);
  }, []);

  const replace = useCallback((name: RouteName, params?: any) => {
    setStack(current => [...current.slice(0, -1), makeRoute(name, params)]);
  }, []);

  const reset = useCallback((name: RouteName, params?: any) => {
    setStack([makeRoute(name, params)]);
  }, []);

  const goBack = useCallback(() => {
    setStack(current => (current.length > 1 ? current.slice(0, -1) : current));
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      const current = stackRef.current;
      if (current.length > 1) {
        goBack();
        return true;
      }
      if (current[0]?.name !== homeRoute) {
        reset(homeRoute);
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [goBack, homeRoute, reset]);

  const value = useMemo<Navigation>(
    () => ({
      stack,
      current: stack[stack.length - 1],
      canGoBack: stack.length > 1,
      navigate: navigate as Navigation['navigate'],
      replace: replace as Navigation['replace'],
      reset: reset as Navigation['reset'],
      goBack,
    }),
    [stack, navigate, replace, reset, goBack],
  );

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

export function useNavigation(): Navigation {
  const context = useContext(NavigationContext);
  if (!context) throw new Error('useNavigation must be used within a NavigationProvider');
  return context;
}

// --- Header actions -------------------------------------------------------------------------

interface HeaderContextValue {
  setRight: (routeKey: string, node: React.ReactNode | null) => void;
  rightFor: (routeKey: string) => React.ReactNode | null;
}

const HeaderContext = createContext<HeaderContextValue | null>(null);
const RouteKeyContext = createContext<string | null>(null);

export function HeaderProvider({children}: {children: React.ReactNode}) {
  const [actions, setActions] = useState<Record<string, React.ReactNode | null>>({});
  const setRight = useCallback((routeKey: string, node: React.ReactNode | null) => {
    setActions(current => ({...current, [routeKey]: node}));
  }, []);
  const value = useMemo(() => ({setRight, rightFor: (key: string) => actions[key] ?? null}), [actions, setRight]);
  return <HeaderContext.Provider value={value}>{children}</HeaderContext.Provider>;
}

export const RouteKeyProvider = RouteKeyContext.Provider;

/** True when the calling screen is the visible top of the stack (always true outside a stack). */
export function useIsFocused(): boolean {
  const routeKey = useContext(RouteKeyContext);
  const navigation = useContext(NavigationContext);
  if (!routeKey || !navigation) return true;
  return navigation.current.key === routeKey;
}

export function useHeaderActions() {
  const context = useContext(HeaderContext);
  if (!context) throw new Error('useHeaderActions must be used within a HeaderProvider');
  return context;
}

/** Lets a screen place an action (e.g. a filter or "new" button) in the app header. */
export function useHeaderRight(node: React.ReactNode | null, deps: unknown[]) {
  const context = useContext(HeaderContext);
  const routeKey = useContext(RouteKeyContext);
  useEffect(() => {
    if (!context || !routeKey) return;
    context.setRight(routeKey, node);
    return () => context.setRight(routeKey, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey, ...deps]);
}
