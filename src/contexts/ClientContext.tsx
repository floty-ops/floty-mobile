// Mirrors floty-frontend-new/lib/context/client.context.tsx: loads the signed-in user's client
// (its plan's feature flags) so navigation hides modules the client hasn't enabled.
import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {useAuth} from './AuthContext';
import {Client, clientService} from '../services/client.service';
import {isPlatformStaffUser} from '../access/platform';
import {errorMessage} from '../services/api.service';

interface ClientContextType {
  client: Client | null;
  isLoading: boolean;
  error: string | null;
  isFeatureEnabled: (featureId: string) => boolean;
  refreshClient: () => Promise<void>;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export function ClientProvider({children}: {children: React.ReactNode}) {
  const {user, isAuthenticated, isLoading: isAuthLoading} = useAuth();
  const [client, setClient] = useState<Client | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadClient = useCallback(async () => {
    if (isAuthLoading) return;
    if (!isAuthenticated || !user) {
      setClient(null);
      setError(null);
      setIsLoading(false);
      return;
    }
    // Platform staff and employees have no client plan to load (same as web).
    if (isPlatformStaffUser(user) || user.role === 'employee') {
      setClient(null);
      setError(null);
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      setError(null);
      setClient(await clientService.getMyClient());
    } catch (err) {
      setError(errorMessage(err, 'Failed to load client data'));
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthLoading, isAuthenticated, user?.id, user?.role, user?.clientId]);

  useEffect(() => {
    loadClient();
  }, [loadClient]);

  const isFeatureEnabled = useCallback(
    (featureId: string) => (client ? clientService.isFeatureEnabled(client, featureId) : false),
    [client],
  );

  const value = useMemo(
    () => ({client, isLoading, error, isFeatureEnabled, refreshClient: loadClient}),
    [client, isLoading, error, isFeatureEnabled, loadClient],
  );

  return <ClientContext.Provider value={value}>{children}</ClientContext.Provider>;
}

export function useClient(): ClientContextType {
  const context = useContext(ClientContext);
  if (!context) {
    throw new Error('useClient must be used within a ClientProvider');
  }
  return context;
}
