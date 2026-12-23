module.exports = function (api) {
  api.cache(true);
  return {
    // NativeWind's JSX runtime makes className work on React Native components.
    presets: [["babel-preset-expo", { jsxImportSource: "nativewind" }]],
    // The NativeWind plugin, without the "nativewind/babel" preset: that preset also adds
    // react-native-reanimated/plugin, which babel-preset-expo already includes, and the
    // duplicate fails on React Native's own source.
    plugins: [require("react-native-css-interop/dist/babel-plugin").default],
  };
};
