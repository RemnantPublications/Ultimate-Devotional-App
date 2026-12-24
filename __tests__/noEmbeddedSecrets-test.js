// Guards against re-adding the App Store shared secret (or similar
// server-side credentials) to the app source, where it ships to every device.
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'src');

const walk = dir =>
  fs.readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === 'BookJson' ? [] : walk(full);
    }
    return /\.(js|jsx|ts|tsx)$/.test(entry.name) ? [full] : [];
  });

test('source files contain no shared-secret exports or 32-hex literals', () => {
  const offenders = [];
  for (const file of walk(SRC)) {
    const code = fs.readFileSync(file, 'utf8');
    if (
      /^\s*export\s+const\s+(validReceiptPassword|sharedSecret|apiKey)\b/m.test(
        code,
      )
    ) {
      offenders.push(`${path.relative(SRC, file)}: secret export`);
    }
    if (/['"`][0-9a-f]{32}['"`]/i.test(code)) {
      offenders.push(`${path.relative(SRC, file)}: 32-hex literal`);
    }
  }
  expect(offenders).toEqual([]);
});
