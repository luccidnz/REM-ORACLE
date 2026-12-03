import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = (path) => fs.readFileSync(path, 'utf8');
const exists = (path) => fs.existsSync(path);

test('REM ORACLE brand system wires each approved artwork to its intended surface', () => {
  const appJson = JSON.parse(read('app.json'));
  const boot = read('app/index.tsx');
  const onboarding = read('app/onboarding.tsx');
  const profile = read('app/(tabs)/profile.tsx');

  const requiredAssets = [
    'assets/branding/rem-oracle-emblem.png',
    'assets/branding/rem-oracle-icon-mark.png',
    'assets/branding/rem-oracle-lockup-horizontal.png',
    'assets/branding/rem-oracle-lockup-square.png',
    'assets/branding/rem-oracle-splash-portrait.png',
    'assets/branding/rem-oracle-icon.png',
    'assets/branding/rem-oracle-adaptive.png',
    'assets/branding/rem-oracle-favicon.png',
    'assets/branding/seal.png',
    'assets/branding/veil.jpg',
    'assets/branding/wordmark.png',
  ];
  requiredAssets.forEach((asset) => assert.equal(exists(asset), true, `${asset} must exist`));

  assert.equal(appJson.expo.icon, './assets/branding/rem-oracle-icon.png');
  assert.equal(appJson.expo.android.adaptiveIcon.foregroundImage, './assets/branding/rem-oracle-adaptive.png');
  const splashPlugin = appJson.expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen');
  assert.equal(splashPlugin?.[1].image, './assets/branding/rem-oracle-emblem.png');
  assert.equal(appJson.expo.web.favicon, './assets/branding/rem-oracle-favicon.png');

  assert.match(boot, /rem-oracle-splash-portrait\.png/);
  assert.match(onboarding, /branding\/seal\.png/);
  assert.match(onboarding, /branding\/veil\.jpg/);
  assert.match(profile, /branding\/wordmark\.png/);
});
