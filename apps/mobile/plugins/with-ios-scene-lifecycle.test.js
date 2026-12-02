/**
 * @jest-environment node
 */
const fs = require('node:fs');
const path = require('node:path');
const {
  patchAppDelegate,
  patchInfoPlist,
  SCENE_DELEGATE_SWIFT,
} = require('./with-ios-scene-lifecycle');

// AppDelegate.swift from expo-template-bare-minimum@54 (what `expo prebuild` generates).
const template = fs.readFileSync(
  path.join(__dirname, '__fixtures__', 'AppDelegate.sdk54.swift'),
  'utf8',
);

describe('with-ios-scene-lifecycle', () => {
  it('moves window creation out of AppDelegate and keeps launchOptions', () => {
    const out = patchAppDelegate(template);
    expect(out).not.toContain('window = UIWindow(frame: UIScreen.main.bounds)');
    expect(out).not.toMatch(/factory\.startReactNative\(/);
    expect(out).toContain('var launchOptions: [UIApplication.LaunchOptionsKey: Any]?');
    expect(out).toContain('self.launchOptions = launchOptions');
    // The factory is still created and bound, and super is still called.
    expect(out).toContain('bindReactNativeFactory(factory)');
    expect(out).toContain(
      'return super.application(application, didFinishLaunchingWithOptions: launchOptions)',
    );
  });

  it('is idempotent', () => {
    const once = patchAppDelegate(template);
    expect(patchAppDelegate(once)).toBe(once);
  });

  it('fails loudly on an unknown template instead of producing a broken app', () => {
    expect(() => patchAppDelegate('class AppDelegate {}')).toThrow(/does not match/);
  });

  it('declares one scene that uses SceneDelegate', () => {
    const plist = patchInfoPlist({ CFBundleName: 'VIBE' });
    expect(plist.CFBundleName).toBe('VIBE');
    expect(plist.UIApplicationSceneManifest).toEqual({
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).SceneDelegate',
          },
        ],
      },
    });
  });

  it('SceneDelegate starts React Native in the scene window and forwards links', () => {
    expect(SCENE_DELEGATE_SWIFT).toContain(
      'class SceneDelegate: UIResponder, UIWindowSceneDelegate',
    );
    expect(SCENE_DELEGATE_SWIFT).toContain('UIWindow(windowScene: windowScene)');
    expect(SCENE_DELEGATE_SWIFT).toContain('factory.startReactNative(');
    expect(SCENE_DELEGATE_SWIFT).toContain('openURLContexts');
    expect(SCENE_DELEGATE_SWIFT).toContain('continue userActivity');
    expect(SCENE_DELEGATE_SWIFT).toContain('launchOptions[.url] = url');
  });
});
