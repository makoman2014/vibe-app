// Metro config for a pnpm monorepo: watch the workspace root so that
// changes in packages/shared are picked up.
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// Web (used for e2e tests): prefer the packages' React Native builds. zustand's
// ESM build uses import.meta, which Metro's web bundle cannot run.
config.resolver.unstable_conditionsByPlatform = {
  ...config.resolver.unstable_conditionsByPlatform,
  web: ['browser', 'react-native'],
};

module.exports = config;
