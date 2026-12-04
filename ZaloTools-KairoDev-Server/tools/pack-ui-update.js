// tools/pack-ui-update.js — Build & Ed25519-sign a UI hot-update bundle for Updater.checkUi()
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const { DATA_DIR, UPDATES_UI_DIR } = require('../store');

const UI_DIR = path.resolve(__dirname, '../../ZaloTools-KairoDev-Source/renderer');
const PRIV_KEY_PATH = path.join(DATA_DIR, 'update-private.pem');
const PUB_KEY_PATH = path.join(DATA_DIR, 'update-public.pem');

function ensureKeypair() {
  if (fs.existsSync(PRIV_KEY_PATH) && fs.existsSync(PUB_KEY_PATH)) {
    return {
      privateKey: crypto.createPrivateKey(fs.readFileSync(PRIV_KEY_PATH, 'utf8')),
      publicKeyPem: fs.readFileSync(PUB_KEY_PATH, 'utf8'),
    };
  }
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pubPem = publicKey.export({ type: 'spki', format: 'pem' });
  const privPem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(PUB_KEY_PATH, pubPem, 'utf8');
  fs.writeFileSync(PRIV_KEY_PATH, privPem, { encoding: 'utf8', mode: 0o600 });
  return { privateKey, publicKeyPem: pubPem };
}

function collectFiles(dir, base = dir, acc = {}) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(base, full).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      collectFiles(full, base, acc);
    } else if (entry.isFile()) {
      acc[rel] = fs.readFileSync(full).toString('base64');
    }
  }
  return acc;
}

function main() {
  const version = process.argv[2] || '2.0.1';
  const minShell = process.argv[3] || '2.0.0';
  const { privateKey } = ensureKeypair();

  const files = collectFiles(UI_DIR);
  const bundleJson = JSON.stringify({ version, files });
  const gzBuffer = zlib.gzipSync(Buffer.from(bundleJson, 'utf8'));
  const digest = crypto.createHash('sha256').update(gzBuffer).digest();
  const signature = crypto.sign(null, digest, privateKey).toString('base64');

  const fileName = `ui-${version}.json.gz`;
  fs.mkdirSync(UPDATES_UI_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPDATES_UI_DIR, fileName), gzBuffer);

  const manifest = {
    version,
    minShell,
    file: fileName,
    sha256: digest.toString('hex'),
    signature,
    notes: `UI bundle ${version}`,
  };
  fs.writeFileSync(
    path.join(UPDATES_UI_DIR, 'latest.json'),
    JSON.stringify(manifest, null, 2),
    'utf8'
  );
  console.log(`Packed UI v${version} -> ${path.join(UPDATES_UI_DIR, fileName)} (${gzBuffer.length} bytes)`);
  console.log(`Public key saved at: ${PUB_KEY_PATH}`);
}

main();
