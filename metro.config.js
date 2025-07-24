const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  transformer: {
    babelTransformerPath: require.resolve('react-native-svg-transformer'),
  },
  resolver: {
    assetExts: getDefaultConfig(__dirname).resolver.assetExts.filter(ext => ext !== 'svg'),
    sourceExts: [...getDefaultConfig(__dirname).resolver.sourceExts, 'svg'],
  },
  // Enable new debugger to disable Flipper completely
  unstable_experiments: {
    enableNewDebugger: true,
    enableOpenDebuggerRedirect: true,
    enableNetworkInspector: true,
  },
  // Block Flipper requests as backup
  server: {
    enhanceMiddleware: (middleware, server) => {
      return (req, res, next) => {
        // Block all Flipper-related requests
        if (req.url && (
          req.url.includes('flipper://') ||
          req.url.includes('/flipper') ||
          req.url.includes('flipper')
        )) {
          console.log('🚫 Blocked Flipper request:', req.url);
          return res.end();
        }
        return middleware(req, res, next);
      };
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
