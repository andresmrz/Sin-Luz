// Signs release builds with SinLuz's own key when the build machine provides it.
// GitHub Actions decodes the key from the repository secrets and sets these variables:
//   SINLUZ_ALMACEN  path to the .jks file
//   SINLUZ_CLAVE    its password (the same for the store and the key)
//   SINLUZ_ALIAS    the key's alias (default "sinluz")
// Without them (a local build) the release build keeps Expo's debug key.
const { withAppBuildGradle } = require('expo/config-plugins');

const CONFIG = `
        release {
            if (System.getenv('SINLUZ_ALMACEN')) {
                storeFile file(System.getenv('SINLUZ_ALMACEN'))
                storePassword System.getenv('SINLUZ_CLAVE')
                keyAlias System.getenv('SINLUZ_ALIAS') ?: 'sinluz'
                keyPassword System.getenv('SINLUZ_CLAVE')
            }
        }`;

module.exports = function firmaAndroid(config) {
  return withAppBuildGradle(config, (cfg) => {
    let g = cfg.modResults.contents;
    if (g.includes('SINLUZ_ALMACEN')) return cfg;

    const debugConfig = /signingConfigs\s*\{\s*debug\s*\{[^}]*\}/;
    if (!debugConfig.test(g)) throw new Error('firma-android: signingConfigs.debug not found');
    g = g.replace(debugConfig, (m) => m + CONFIG);

    // Only the release build type: its line comes after "release {" inside buildTypes.
    const releaseUsesDebug = /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/;
    if (!releaseUsesDebug.test(g)) throw new Error('firma-android: release signingConfig not found');
    g = g.replace(
      releaseUsesDebug,
      "$1signingConfig System.getenv('SINLUZ_ALMACEN') ? signingConfigs.release : signingConfigs.debug",
    );

    cfg.modResults.contents = g;
    return cfg;
  });
};
