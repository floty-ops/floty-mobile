// Mirrors floty-frontend-new/lib/context/access.context.tsx.
//
// `can*` are strict: true only for permissions the server granted.
// `allows` is permissive while access is unknown (not loaded or failed to load): the web app
// uses it to decide what to *show*, and the backend still enforces every request.
import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {useAuth} from './AuthContext';
import {accessService, MyAccess} from '../services/access.service';

interface AccessContextType {
  access: MyAccess | null;
  isLoading: boolean;
  can: (permission: string) => boolean;
  canAll: (permissions: string[]) => boolean;
  canAny: (permissions: string[]) => boolean;
  allows: (permission: string) => boolean;
  refresh: () => Promise<void>;
}

const AccessContext = createContext<AccessContextType | undefined>(undefined);

export function AccessProvider({children}: {children: React.ReactNode}) {
  const {user, isAuthenticated} = useAuth();
  const [access, setAccess] = useState<MyAccess | null>(null);
  const [settledFor, setSettledFor] = useState<string | null>(null);

  const userId = user?.id != null ? String(user.id) : null;
  const userRole = user?.role;

  const refresh = useCallback(async () => {
    if (!isAuthenticated || !userId) {
      setAccess(null);
      setSettledFor(null);
      return;
    }
    try {
      setAccess(await accessService.getMe());
    } catch {
      setAccess(null);
    } finally {
      setSettledFor(userId);
    }
  }, [isAuthenticated, userId]);

  useEffect(() => {
    setAccess(null);
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh, userRole]);

  const isLoading = isAuthenticated && !!userId && settledFor !== userId;
  const permissionSet = useMemo(() => new Set(access?.permissions ?? []), [access]);

  const value = useMemo<AccessContextType>(
    () => ({
      access,
      isLoading,
      can: permission => permissionSet.has(permission),
      canAll: permissions => permissions.every(p => permissionSet.has(p)),
      canAny: permissions => permissions.some(p => permissionSet.has(p)),
      allows: permission => (access ? permissionSet.has(permission) : true),
      refresh,
    }),
    [access, isLoading, permissionSet, refresh],
  );

  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function usePermissions(): AccessContextType {
  const context = useContext(AccessContext);
  if (!context) {
    throw new Error('usePermissions must be used within an AccessProvider');
  }
  return context;
}

/** Renders children only when the user is allowed (same semantics as the web <Allow>). */
export function Allow({
  permission,
  mode = 'all',
  children,
  fallback = null,
}: {
  permission: string | string[];
  mode?: 'all' | 'any';
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const {allows} = usePermissions();
  const required = Array.isArray(permission) ? permission : [permission];
  const allowed = mode === 'any' ? required.some(allows) : required.every(allows);
  return <>{allowed ? children : fallback}</>;
}
