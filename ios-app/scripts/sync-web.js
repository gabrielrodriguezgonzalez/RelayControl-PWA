#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const iosApp = path.resolve(__dirname, '..');
const out = path.join(iosApp, 'web');
const files = [
  'index.html',
  'styles.css',
  'app.js',
  'manifest.webmanifest',
  'icon.svg',
  'icon-192.png',
  'icon-512.png'
];

fs.mkdirSync(out, { recursive: true });
for (const f of files) {
  const src = path.join(root, f);
  const dst = path.join(out, f);
  if (!fs.existsSync(src)) throw new Error(`Falta ${src}`);
  fs.copyFileSync(src, dst);
  console.log('copiado', f);
}

const bridgeSrc = path.join(iosApp, 'ble-capacitor-bridge.js');
const bridgeDst = path.join(out, 'ble-capacitor-bridge.js');
fs.copyFileSync(bridgeSrc, bridgeDst);
console.log('copiado ble-capacitor-bridge.js');

const indexPath = path.join(out, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
if (!html.includes('ble-capacitor-bridge.js')) {
  html = html.replace('<script src="app.js', '<script src="ble-capacitor-bridge.js"></script>\n  <script src="app.js');
  fs.writeFileSync(indexPath, html);
  console.log('index.html parcheado con puente BLE');
}

console.log('Web copiada a ios-app/web. Ejecuta npx cap sync ios.');
