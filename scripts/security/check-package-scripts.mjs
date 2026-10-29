import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const base = process.argv[2];
const lifecycleNames = new Set([
  'preinstall', 'install', 'postinstall', 'prepare',
  'prestart', 'start', 'poststart', 'dev', 'build',
]);
const alwaysReview = new Set([
  'preinstall', 'install', 'postinstall', 'prepare', 'prestart', 'poststart',
]);
const suspicious = /(?:\bcurl\b|\bwget\b|powershell|\b(?:ba|z|k)?sh\b|cmd\.exe|\beval\b|child_process|\bexec(?:File)?\b|\bspawn\b|base64|fromCharCode|Buffer\.from|https?:\/\/|(?:^|[;&| ])(?:\/tmp|%TEMP%|\$TMPDIR)[/\\]|\bnode\s+\S+)/i;

function scriptsFrom(text) {
  return JSON.parse(text).scripts ?? {};
}

const current = scriptsFrom(readFileSync('package.json', 'utf8'));
let previous = {};
if (base) {
  try {
    previous = scriptsFrom(execFileSync('git', ['show', `${base}:package.json`], { encoding: 'utf8' }));
  } catch {
    previous = {};
  }
}

const findings = [];
for (const name of lifecycleNames) {
  const before = previous[name];
  const after = current[name];
  if (after === undefined || after === before) continue;
  if (alwaysReview.has(name) || suspicious.test(after)) {
    findings.push(`${name} = ${JSON.stringify(after)}`);
  }
}

if (findings.length) {
  console.error('Suspicious package lifecycle script changes:');
  for (const finding of findings) console.error(`  ${finding}`);
  process.exit(1);
}

console.log('No suspicious package lifecycle script changes detected.');
