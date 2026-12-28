// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // expo-sqlite resolves fine in Metro; eslint-plugin-import can't read its exports map
    rules: { 'import/no-unresolved': ['error', { ignore: ['^expo-sqlite$'] }] },
  },
]);
