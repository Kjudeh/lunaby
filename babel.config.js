module.exports = (api) => {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          alias: {
            // Mirrored in tsconfig.json "paths": { "@/*": ["src/*"] }
            '@': './src',
          },
        },
      ],
      // expo-router/babel removed — merged into babel-preset-expo in SDK 50+
      // react-native-reanimated/plugin MUST be last
      'react-native-reanimated/plugin',
    ],
  };
};
