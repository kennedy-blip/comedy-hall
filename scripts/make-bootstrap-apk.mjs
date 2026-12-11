#!/usr/bin/env node
/** Prebuild: write public/downloads/laughloom-bootstrap.apk + release.json. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { buildBootstrapApk, RELEASE } from '../src/lib/apk/bootstrap.js';

mkdirSync('public/downloads', { recursive: true });
const bytes = buildBootstrapApk();
writeFileSync('public/downloads/laughloom-bootstrap.apk', bytes);
const sha = createHash('sha256').update(bytes).digest('hex');
const release = {
  ...RELEASE,
  file: 'laughloom-bootstrap.apk',
  url: '/downloads/laughloom-bootstrap.apk',
  sizeBytes: bytes.length,
  sha256: sha,
  ciArtifact: 'build-and-bundle-apk / laughloom-release-apk'
};
writeFileSync('public/downloads/release.json', JSON.stringify(release, null, 2));
console.log(`✔ bootstrap APK synthesized · ${bytes.length} bytes · sha256 ${sha.slice(0, 16)}…`);
