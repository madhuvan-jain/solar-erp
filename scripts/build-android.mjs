import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const windows = process.platform === 'win32';
const appVersion = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const variant = process.argv[2] === 'aab' ? 'aab' : 'apk';
const flavor = variant === 'aab' ? 'play' : 'direct';
const paymentProvider = flavor === 'play' ? 'play' : 'razorpay';
const localTools = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'solar-erp-build-tools');
const javaHome = process.env.JAVA_HOME || (windows
  ? path.join(localTools, 'jdk-21')
  : path.join(os.homedir(), `jdk-${process.env.JAVA_MAJOR || '21'}`));
const androidHome = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || (windows
  ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Android', 'Sdk')
  : path.join(os.homedir(), 'android-sdk'));
const java = path.join(javaHome, 'bin', windows ? 'java.exe' : 'java');
const keytool = path.join(javaHome, 'bin', windows ? 'keytool.exe' : 'keytool');
const buildEnv = { ...process.env, JAVA_HOME: javaHome, ANDROID_HOME: androidHome, ANDROID_SDK_ROOT: androidHome };
const localPropertiesPath = path.join(root, 'android', 'local.properties');
const keystorePath = path.join(root, 'android', 'suryasetu-release.jks');
const keystorePropertiesPath = path.join(root, 'android', 'keystore.properties');

function run(name, command, args, options = {}) {
  console.log(`\n${name}`);
  const windowsCommand = windows && command === 'npm' ? 'npm.cmd'
    : windows && command === 'npx' ? 'npx.cmd'
      : command;
  const result = spawnSync(windowsCommand, args, {
    cwd: root,
    stdio: 'inherit',
    shell: windows && /\.(cmd|bat)$/i.test(windowsCommand),
    ...options,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${name} failed with exit code ${result.status}`);
}

if (!existsSync(java)) throw new Error(`Java was not found at ${java}. Install JDK 21 or set JAVA_HOME.`);
if (!existsSync(path.join(androidHome, 'platforms', 'android-36'))) {
  throw new Error(`Android SDK platform 36 was not found under ${androidHome}. Install Android SDK Platform 36.`);
}

const javaVersion = spawnSync(java, ['-version'], { encoding: 'utf8' });
const versionText = `${javaVersion.stdout || ''}\n${javaVersion.stderr || ''}`;
const major = versionText.match(/version "(?:1\.)?(\d+)/);
if (javaVersion.status !== 0 || !major || Number(major[1]) < 21) {
  throw new Error(`JDK 21 or newer is required. Detected: ${versionText.trim() || 'unknown Java version'}`);
}

const keyExists = existsSync(keystorePath);
const propertiesExist = existsSync(keystorePropertiesPath);
if (keyExists !== propertiesExist) {
  throw new Error('Android signing key and keystore.properties must both exist or both be absent. Restore the matching backup.');
}
if (!keyExists) {
  const password = randomBytes(24).toString('base64url');
  run('Creating the Android release signing key (keep the key and its password backed up)', keytool, [
    '-genkeypair', '-v', '-keystore', keystorePath, '-alias', 'suryasetu',
    '-keyalg', 'RSA', '-keysize', '4096', '-validity', '36500',
    '-storepass', password, '-keypass', password, '-dname', 'CN=SuryaSetu, O=SuryaSetu, C=IN',
  ]);
  writeFileSync(keystorePropertiesPath,
    `storeFile=suryasetu-release.jks\nstorePassword=${password}\nkeyAlias=suryasetu\nkeyPassword=${password}\n`,
    { mode: 0o600 });
  console.log('Signing files created in android/. Back them up securely; never commit them.');
}

const sdkPath = androidHome.replace(/\\/g, '/');
let localProperties = existsSync(localPropertiesPath) ? readFileSync(localPropertiesPath, 'utf8') : '';
if (/^sdk\.dir=.*$/m.test(localProperties)) {
  localProperties = localProperties.replace(/^sdk\.dir=.*$/m, `sdk.dir=${sdkPath}`);
} else {
  localProperties += `${localProperties && !localProperties.endsWith('\n') ? '\n' : ''}sdk.dir=${sdkPath}\n`;
}
writeFileSync(localPropertiesPath, localProperties);

run('Building the app with its native security policy', 'npm', ['run', 'build'], {
  env: { ...process.env, CAP_BUILD: '1', VITE_ANDROID_PAYMENT_PROVIDER: paymentProvider },
});
try {
  run('Syncing Capacitor Android project', 'npx', ['cap', 'sync', 'android']);
} finally {
  run('Restoring the normal website build', 'npm', ['run', 'build']);
}

const gradle = windows ? 'gradlew.bat' : './gradlew';
const gradleTask = variant === 'aab' ? 'bundlePlayRelease' : 'assembleDirectRelease';
run(`Building the signed Android ${variant.toUpperCase()}`, gradle, ['--no-daemon', gradleTask], {
  cwd: path.join(root, 'android'),
  env: buildEnv,
});

const builtFile = variant === 'aab'
  ? path.join(root, 'android', 'app', 'build', 'outputs', 'bundle', 'playRelease', 'app-play-release.aab')
  : path.join(root, 'android', 'app', 'build', 'outputs', 'apk', 'direct', 'release', 'app-direct-release.apk');
const outputFile = path.resolve(root, '..', `SuryaSetu-${appVersion}.${variant}`);
if (!existsSync(builtFile)) throw new Error(`Gradle completed but expected output was not found: ${builtFile}`);
copyFileSync(builtFile, outputFile);
console.log(`\nAndroid ${variant.toUpperCase()} ready: ${outputFile}`);
