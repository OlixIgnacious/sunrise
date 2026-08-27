const path = require('path');

const appJson = require('./app.json');

/**
 * Notifee ships its native `core` artifact in a maven repo inside its own npm
 * package instead of publishing to Maven Central. It does try to register that
 * repo itself, but under `--configure-on-demand` (which `expo run:android`
 * uses) its build.gradle is evaluated too late, and the app's dependency
 * resolution fails with "Could not find app.notifee:core".
 *
 * Registering it ourselves fixes that. The path has to be absolute: a relative
 * one is resolved against `android/` rather than the project root. Resolving it
 * from the package location keeps that portable across machines and CI instead
 * of hardcoding a local path.
 */
const notifeeMavenRepo = path.join(
  path.dirname(require.resolve('@notifee/react-native/package.json')),
  'android',
  'libs',
);

module.exports = () => {
  const config = appJson.expo;

  for (const plugin of config.plugins) {
    if (Array.isArray(plugin) && plugin[0] === 'expo-build-properties') {
      plugin[1].android = { ...plugin[1].android, extraMavenRepos: [notifeeMavenRepo] };
    }
  }

  return config;
};
