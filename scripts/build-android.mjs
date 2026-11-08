// Build the Capacitor Android debug APK.
//
// Capacitor 8 requires Java 21. Set JAVA_HOME to a JDK 21 install before
// running this script if your default JDK is newer/older.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const vite = path.join(root, 'node_modules/vite/bin/vite.js');
const capacitor = path.join(root, 'node_modules/@capacitor/cli/bin/capacitor');
const gradlew = path.join(root, 'android/gradlew');

function run(command, args, cwd = root, env = process.env) {
  const result = spawnSync(command, args, { cwd, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${path.basename(command)} ${args.join(' ')} failed (exit ${result.status})`);
  }
}

if (!existsSync(vite)) throw new Error('Vite is not installed. Run npm install.');
if (!existsSync(gradlew)) throw new Error('android/gradlew is missing. Run the Capacitor Android setup.');
if (!process.env.JAVA_HOME) {
  console.warn('[android] JAVA_HOME is not set. Capacitor 8 needs Java 21.');
}

run(process.execPath, [vite, 'build']);
run(process.execPath, [capacitor, 'sync', 'android']);
run(gradlew, ['assembleDebug', '--no-daemon'], path.join(root, 'android'));

const apk = path.join(root, 'android/app/build/outputs/apk/debug/app-debug.apk');
if (!existsSync(apk)) throw new Error('Gradle finished but the debug APK is missing.');
console.log(`[android] debug APK ready: ${apk}`);
