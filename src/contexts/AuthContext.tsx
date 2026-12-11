// Auth Context for React Native - Matches Frontend Implementation

import React, {createContext, useCallback, useContext, useEffect, useState} from 'react';
import {
  AuthState,
  LoginCredentials,
  User,
  AuthResponse,
} from '../services/auth.service';
import {authService} from '../services/auth.service';
import {apiService} from '../services/api.service';

interface AuthContextType extends AuthState {
  login: (credentials: LoginCredentials) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  refreshProfile: () => Promise<User>;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => {
    throw new Error('AuthProvider not initialized');
  },
  logout: async () => {
    throw new Error('AuthProvider not initialized');
  },
  refreshAuth: async () => { throw new Error('AuthProvider not initialized'); },
  refreshProfile: async () => { throw new Error('AuthProvider not initialized'); },
});

export function AuthProvider({children}: {children: React.ReactNode}) {
  const [state, setState] = useState<AuthState>(initialState);

  const initializeAuth = useCallback(async () => {
    try {
      console.log('Initializing auth state');
      
      // Check if user is authenticated from storage
      const isAuthenticated = await authService.isAuthenticated();
      
      if (isAuthenticated) {
      const accessToken = authService.getAccessToken();
      const user = authService.getUser();
        console.log('Auth initialization: User is authenticated', {hasToken: !!accessToken, hasUser: !!user, user});

      setState({
        user,
        accessToken,
        refreshToken: null,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        console.log('Auth initialization: No stored auth data found');
        setState({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        isLoading: false,
      });
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      setState({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  }, []);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  // Mirrors the web client: a 401 on an authenticated request means the token expired or
  // was revoked, so the session ends and the user is returned to the login screen.
  useEffect(() => {
    let expiring = false;
    return apiService.onUnauthorized(() => {
      if (expiring) return;
      expiring = true;
      authService.expireSession().finally(() => {
        expiring = false;
        setState({...initialState, isLoading: false, sessionExpired: true});
      });
    });
  }, []);

  const refreshAuth = useCallback(async () => {
    console.log('Manual auth refresh triggered');
    await initializeAuth();
  }, [initializeAuth]);

  const refreshProfile = useCallback(async (): Promise<User> => {
    const profile = await authService.getProfile();
    setState(current => ({...current, user: profile}));
    return profile;
  }, []);

  const login = async (credentials: LoginCredentials): Promise<AuthResponse> => {
    try {
      // The login screen shows its own progress. Toggling the global isLoading here would
      // swap the login screen for the splash, unmounting it and losing any error message.
      const response = await authService.login(credentials);
      console.log('Login successful, setting state:', {
        user: response.user,
        hasToken: !!response.token,
      });
      setState({
        user: response.user,
        accessToken: response.token,
        refreshToken: null,
        isAuthenticated: true,
        isLoading: false,
      });
      return response;
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      setState(prev => ({...prev, isLoading: true}));
      await authService.logout();
      setState({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
      });
    } catch (error) {
      setState(prev => ({...prev, isLoading: false}));
      throw error;
    }
  };

  const value = {
    ...state,
    login,
    logout,
    refreshAuth,
    refreshProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  return context;
}; 
