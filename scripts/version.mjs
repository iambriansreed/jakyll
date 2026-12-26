// Run by publish.yml: work out the version from the commits since the last tag
// that touch the package, and write it to package.json and package-lock.json.
// Prints the version. A higher version set by hand in package.json wins, which is
// how to release 1.0.0.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { nextVersion, readMessages } from './commits.mjs';

const PACKAGE = 'packages/jakyll';

const readJson = (file) => JSON.parse(readFileSync(file, 'utf-8'));
const writeJson = (file, value) => writeFileSync(file, JSON.stringify(value, null, 4) + '\n');

const describe = ['describe', '--tags', '--abbrev=0', '--match', 'v[0-9]*'];
const lastTag = execFileSync('git', describe, { encoding: 'utf-8' }).trim();
const pkg = readJson(`${PACKAGE}/package.json`);
const lock = readJson('package-lock.json');

const fromCommits = nextVersion(lastTag.slice(1), readMessages(`${lastTag}..HEAD`, PACKAGE));
const isHigher = (a, b) => a.localeCompare(b, 'en', { numeric: true }) > 0;
const version = isHigher(pkg.version, fromCommits) ? pkg.version : fromCommits;

if (pkg.version !== version) {
    pkg.version = version;
    writeJson(`${PACKAGE}/package.json`, pkg);
}
if (lock.packages[PACKAGE].version !== version) {
    lock.packages[PACKAGE].version = version;
    writeJson('package-lock.json', lock);
}

console.log(version);
