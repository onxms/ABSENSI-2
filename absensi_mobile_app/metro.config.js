const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Add support for .cjs and .mjs extensions for date-fns and other modern modules
config.resolver.sourceExts.push('cjs');
config.resolver.sourceExts.push('mjs');

module.exports = withNativeWind(config, { input: "./global.css" });
