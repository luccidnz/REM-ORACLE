const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const sourceDirectory = path.join(__dirname, 'src') + path.sep;
config.resolver.assetExts.push('glsl', 'vert', 'frag', 'wasm');
// Bundle the original approved Vorbis loop as an asset, not a source module.
if (!config.resolver.assetExts.includes('ogg')) config.resolver.assetExts.push('ogg');
// The offline engine also runs under Node, where its emitted ESM imports use .js.
// Resolve those local source references to TypeScript when bundling for Expo.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const isProjectSource = context.originModulePath.startsWith(sourceDirectory);
  const localScript = /^\.{1,2}\/.+\.js$/.test(moduleName);
  const request = isProjectSource && localScript ? moduleName.slice(0, -3) : moduleName;
  return context.resolveRequest(context, request, platform);
};
module.exports = config;
