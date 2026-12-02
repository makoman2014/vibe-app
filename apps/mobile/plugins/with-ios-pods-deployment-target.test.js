/**
 * @jest-environment node
 */
const fs = require('node:fs');
const path = require('node:path');
const { patchPodfile, MIN_IOS } = require('./with-ios-pods-deployment-target');

// Podfile from expo-template-bare-minimum@54 (what `expo prebuild` generates).
const template = fs.readFileSync(path.join(__dirname, '__fixtures__', 'Podfile.sdk54'), 'utf8');

describe('with-ios-pods-deployment-target', () => {
  it('raises every pod target below the minimum inside post_install', () => {
    const out = patchPodfile(template);
    const postInstall = out.slice(out.indexOf('post_install do |installer|'));
    expect(postInstall).toContain(
      "build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.1'",
    );
    // Runs after React Native's own post-install step, still inside the block.
    expect(postInstall.indexOf('react_native_post_install(')).toBeLessThan(
      postInstall.indexOf('installer.pods_project.targets.each'),
    );
    expect(postInstall.trimEnd().endsWith('end\nend')).toBe(true);
    expect(MIN_IOS).toBe('15.1');
  });

  it('is idempotent', () => {
    const once = patchPodfile(template);
    expect(patchPodfile(once)).toBe(once);
  });

  it('fails loudly on an unknown Podfile', () => {
    expect(() => patchPodfile("platform :ios, '15.1'\n")).toThrow(/react_native_post_install/);
  });
});
