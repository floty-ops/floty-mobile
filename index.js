/**
 * @format
 */

import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';

// Completely disable Flipper debugging and enable new debugger
if (__DEV__) {
  // Disable Flipper globally
  // @ts-ignore
  global.__FLIPPER__ = false;
  
  // Disable Flipper environment variables
  process.env.FLIPPER_DISABLE = 'true';
  process.env.REACT_NATIVE_FLIPPER_DISABLE = 'true';
  
  // Enable new debugger experiment
  process.env.REACT_NATIVE_ENABLE_NEW_DEBUGGER = 'true';
  process.env.REACT_NATIVE_ENABLE_OPEN_DEBUGGER_REDIRECT = 'true';
  process.env.REACT_NATIVE_ENABLE_NETWORK_INSPECTOR = 'true';
  
  // Disable React DevTools hook for Flipper
  // @ts-ignore
  if (global.__REACT_DEVTOOLS_GLOBAL_HOOK__) {
    // @ts-ignore
    global.__REACT_DEVTOOLS_GLOBAL_HOOK__.inject = () => {};
  }
  
  console.log('🔧 Flipper disabled, new debugger enabled for debugging');
}

AppRegistry.registerComponent(appName, () => App);
