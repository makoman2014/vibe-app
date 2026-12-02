/**
 * Expo config plugin: raise every CocoaPods target to the app's minimum iOS
 * version (15.1, the Expo SDK 54 minimum).
 *
 * Why: some pods (SDWebImage via expo-image, RNSVG, AsyncStorage) declare a
 * lower IPHONEOS_DEPLOYMENT_TARGET. Xcode 27 refuses to build targets below
 * iOS 15, so `expo run:ios` fails. The app itself already targets 15.1, so
 * raising the pods changes nothing for users.
 */
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

const MIN_IOS = '15.1';
const MARKER = '# [vibe] pods deployment target';

const SNIPPET = `
    ${MARKER}: Xcode 27 does not build pods below iOS 15 (plugins/with-ios-pods-deployment-target.js).
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |build_config|
        current = build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        if current.nil? || Gem::Version.new(current) < Gem::Version.new('${MIN_IOS}')
          build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${MIN_IOS}'
        end
      end
    end
`;

/** Pure transform of the Podfile, exported for tests. */
function patchPodfile(source) {
  if (source.includes(MARKER)) return source;
  const call = /(\n(\s*)react_native_post_install\([\s\S]*?\n\2\))/;
  if (!call.test(source)) {
    throw new Error(
      '[with-ios-pods-deployment-target] Podfile has no react_native_post_install(...) call. ' +
        'Update the plugin for the new Expo template.',
    );
  }
  return source.replace(call, `$1\n${SNIPPET}`);
}

const withIosPodsDeploymentTarget = (config) =>
  withDangerousMod(config, [
    'ios',
    (cfg) => {
      const file = path.join(cfg.modRequest.platformProjectRoot, 'Podfile');
      fs.writeFileSync(file, patchPodfile(fs.readFileSync(file, 'utf8')));
      return cfg;
    },
  ]);

module.exports = withIosPodsDeploymentTarget;
module.exports.patchPodfile = patchPodfile;
module.exports.MIN_IOS = MIN_IOS;
