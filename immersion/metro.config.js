const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('glsl', 'vert', 'frag', 'wasm');
// The offline engine also runs under Node, where its emitted ESM imports use .js.
// Resolve those local source references to TypeScript when bundling for Expo.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const isProjectSource = context.originModulePath.startsWith(__dirname + '/src/');
  const localScript = /^\.{1,2}\/.+\.js$/.test(moduleName);
  const request = isProjectSource && localScript ? moduleName.slice(0, -3) : moduleName;
  return context.resolveRequest(context, request, platform);
};
module.exports = config;
