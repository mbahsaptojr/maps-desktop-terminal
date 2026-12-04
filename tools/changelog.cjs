'use strict';

const { spawnSync } = require('node:child_process');
const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const baseline = require('../data/changelog-baseline.json');

const root = path.resolve(__dirname, '..');

function git(args) {
  const result = spawnSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    timeout: 5000,
  });
  return result.status === 0 ? result.stdout.trimEnd() : null;
}

function mergedRevision() {
  const branch = git(['symbolic-ref', '--quiet', '--short', 'HEAD']);
  if (branch === 'main' || (!branch && process.env.VERCEL_GIT_COMMIT_REF === 'main')) return 'HEAD';

  const main = git(['rev-list', '--first-parent', 'refs/remotes/origin/main'])
    ?? git(['rev-list', '--first-parent', 'refs/heads/main']);
  const checkout = git(['rev-list', 'HEAD']);
  if (!main || !checkout) return null;
  const checkoutIds = new Set(checkout.split(/\r?\n/));
  return main.split(/\r?\n/).find(sha => checkoutIds.has(sha));
}

function readChangelog() {
  const revision = mergedRevision();
  const log = revision && git(['log', '--topo-order', '--format=%H%x09%cI%x09%s', revision]);
  const commits = log ? log.split(/\r?\n/).map(line => {
    const [sha, timestamp, ...subject] = line.split('\t');
    return [sha, timestamp, subject.join('\t')];
  }) : [];

  const shallowPath = git(['rev-parse', '--git-path', 'shallow']);
  const shallowFile = shallowPath && path.resolve(root, shallowPath);
  const shallowIds = new Set(shallowFile && existsSync(shallowFile)
    ? readFileSync(shallowFile, 'utf8').trim().split(/\r?\n/) : []);
  const boundaries = commits.filter(([sha]) => shallowIds.has(sha));
  const baselineIds = new Set(baseline.entries.map(([sha]) => sha));
  const [baselineTip, baselineDate] = baseline.entries[0];
  const tip = commits[0]?.[0];
  const useBaseline = !tip || (boundaries.length > 0 && (tip === baselineTip || !baselineIds.has(tip)));
  const history = useBaseline ? [...baseline.entries, ...commits] : commits;
  const entries = Array.from(new Map(history.map(entry => [entry[0], entry])).values())
    .sort((a, b) => Date.parse(b[1]) - Date.parse(a[1]));

  const complete = !!tip && (!boundaries.length || (useBaseline && boundaries.every(([sha]) => baselineIds.has(sha))));
  if (!complete) console.warn('Some Git history is unavailable. The changelog may be incomplete.');
  const version = `0.${String(entries.length).padStart(3, '0')}`;
  return { version, updatedAt: commits[0]?.[1] ?? baselineDate, complete, entries };
}

function writeChangelog() {
  const changelog = readChangelog();
  writeFileSync(path.join(root, 'dist', 'changelog-data.js'), `window.MAPS_CHANGELOG = ${JSON.stringify(changelog)};\n`);
}

module.exports = { writeChangelog };
