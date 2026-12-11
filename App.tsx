import React from 'react';
import {StatusBar} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {ThemeProvider, useTheme} from './src/contexts/ThemeContext';
import {AuthProvider, useAuth} from './src/contexts/AuthContext';
import {AccessProvider} from './src/contexts/AccessContext';
import {ClientProvider} from './src/contexts/ClientContext';
import {CurrencyProvider} from './src/contexts/CurrencyContext';
import {NotificationProvider} from './src/contexts/NotificationContext';
import {ToastProvider} from './src/components/ui';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import SplashScreen from './src/components/SplashScreen';

const AppContent: React.FC = () => {
  const {user, isLoading, isAuthenticated} = useAuth();
  const {mounted, isDark} = useTheme();
  // The app draws edge to edge (Android 15+ requires it): transparent bar, icons follow the theme.
  const statusBar = <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />;

  // Splash while the theme and stored session are restored (and during logout).
  if (!mounted || isLoading) {
    return (
      <>
        {statusBar}
        <SplashScreen message={isLoading ? 'Authenticating...' : 'Loading...'} />
      </>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <>
        {statusBar}
        <LoginScreen />
      </>
    );
  }

  return <HomeScreen />;
};

const App: React.FC = () => {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            {/* Same provider order as the web app: permissions and the client's plan load after auth. */}
            <AccessProvider>
              <ClientProvider>
                <CurrencyProvider>
                  <NotificationProvider>
                    <AppContent />
                  </NotificationProvider>
                </CurrencyProvider>
              </ClientProvider>
            </AccessProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
};

export default App;
