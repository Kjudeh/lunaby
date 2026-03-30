// Learn more https://docs.expo.io/guides/customizing-metro
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// @/ path alias — mirrored in tsconfig.json and babel.config.js
config.resolver.alias = { '@': './src' };

// Web stubs for native-only packages that don't bundle on web
const WEB_STUBS = {
  'react-native-purchases': path.resolve(__dirname, 'src/web-stubs/react-native-purchases.ts'),
  'react-native-track-player': path.resolve(__dirname, 'src/web-stubs/react-native-track-player.ts'),
  'react-native-mmkv': path.resolve(__dirname, 'src/web-stubs/react-native-mmkv.ts'),
  'expo-sqlite': path.resolve(__dirname, 'src/web-stubs/expo-sqlite.ts'),
  'expo-secure-store': path.resolve(__dirname, 'src/web-stubs/expo-secure-store.ts'),
  'expo-local-authentication': path.resolve(__dirname, 'src/web-stubs/expo-local-authentication.ts'),
  'expo-brightness': path.resolve(__dirname, 'src/web-stubs/expo-brightness.ts'),
  'expo-haptics': path.resolve(__dirname, 'src/web-stubs/expo-haptics.ts'),
  'expo-network': path.resolve(__dirname, 'src/web-stubs/expo-network.ts'),
  'expo-notifications': path.resolve(__dirname, 'src/web-stubs/expo-notifications.ts'),
  'expo-file-system': path.resolve(__dirname, 'src/web-stubs/expo-file-system.ts'),
  'expo-file-system/legacy': path.resolve(__dirname, 'src/web-stubs/expo-file-system.ts'),
};

// Exclude test files from the bundle — they reference Jest globals unavailable in browsers
config.resolver.blockList = [
  /.*\.test\.[jt]sx?$/,
  /.*\.spec\.[jt]sx?$/,
  /.*\/__tests__\/.*/,
];

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && WEB_STUBS[moduleName]) {
    return { type: 'sourceFile', filePath: WEB_STUBS[moduleName] };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = withNativeWind(config, { input: './global.css' });
