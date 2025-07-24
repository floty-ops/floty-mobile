module.exports = {
  project: {
    ios: {},
    android: {},
  },
  assets: ['./src/assets/'],
  dependencies: {
    'react-native-flipper': {
      platforms: {
        ios: null,
        android: null,
      },
    },
  },
  // Enable new debugger experiment
  experiments: {
    enableNewDebugger: true,
    enableOpenDebuggerRedirect: true,
    enableNetworkInspector: true,
  },
}; 