const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const legacyPackage = path.join(os.homedir(), '.cache/ms-playwright-go/1.57.0/package');
const snapChromium = '/snap/chromium/current/usr/lib/chromium-browser/chrome';

function launchBrowser(options = {}) {
  let packagePath = process.env.PLAYWRIGHT_PATH;
  if (!packagePath) {
    try {
      packagePath = require.resolve('playwright');
    } catch (error) {
      if (!fs.existsSync(legacyPackage)) {
        throw new Error('Install Playwright or set PLAYWRIGHT_PATH to its package directory.', { cause: error });
      }
      packagePath = legacyPackage;
    }
  }
  const { chromium } = require(packagePath);
  const executablePath = process.env.CHROMIUM_PATH ||
    (packagePath === legacyPackage && fs.existsSync(snapChromium) ? snapChromium : undefined);
  const env = { ...process.env };
  if (executablePath === snapChromium && process.arch === 'x64') {
    const libraries = [
      '/snap/chromium/current/usr/lib/x86_64-linux-gnu',
      '/snap/gnome-46-2404/current/usr/lib/x86_64-linux-gnu',
      env.LD_LIBRARY_PATH,
    ];
    env.LD_LIBRARY_PATH = libraries.filter(Boolean).join(path.delimiter);
  }
  return chromium.launch({
    executablePath,
    env,
    headless: true,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
    ...options,
  });
}

module.exports = { launchBrowser };
