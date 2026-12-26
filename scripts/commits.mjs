// The commit message rule, and what each message means for the next version.
// Used by .githooks/commit-msg, by the workflows, and by version.mjs.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/** what a commit of each type does to the version: nothing, unless it changes what users get */
const TYPES = {
    feat: 'minor',
    fix: 'patch',
    perf: 'patch',
    revert: 'patch',
    build: null,
    chore: null,
    ci: null,
    docs: null,
    refactor: null,
    style: null,
    test: null,
};

const HEADER = new RegExp(`^(${Object.keys(TYPES).join('|')})(\\([^()\\s]+\\))?(!)?: \\S`);
const BREAKING_FOOTER = /^BREAKING[ -]CHANGE: /m;

// written by git itself for `git merge` and `git revert`
const GIT_MERGE = /^Merge /;
const GIT_REVERT = /^Revert "/;

const firstLine = (message) =>
    message.split('\n').find((line) => line.trim() && !line.startsWith('#')) ?? '';

export const isValid = (message) =>
    [HEADER, GIT_MERGE, GIT_REVERT].some((pattern) => pattern.test(firstLine(message)));

/**
 * the version after `version`, given the messages since it, or `version` itself
 * when none of them changes what users get
 */
export function nextVersion(version, messages) {
    const levels = messages.map((message) => {
        const header = firstLine(message).match(HEADER);
        if (header?.[3] || BREAKING_FOOTER.test(message)) return 'major';
        if (GIT_MERGE.test(message)) return null;
        // a message that got past the rule may still hide a change, so release it
        return header ? TYPES[header[1]] : 'patch';
    });
    const [major, minor, patch] = version.split('.').map(Number);

    // before 1.0.0, semver puts breaking changes in the minor version
    if (levels.includes('major')) return major ? `${major + 1}.0.0` : `0.${minor + 1}.0`;
    if (levels.includes('minor')) return `${major}.${minor + 1}.0`;
    if (levels.includes('patch')) return `${major}.${minor}.${patch + 1}`;
    return version;
}

/** the messages of the commits in a range, such as `v0.7.0..HEAD`, that touch `paths` */
export function readMessages(range, ...paths) {
    const args = ['log', '--no-merges', '--format=%B%x00', range, '--', ...paths];
    return execFileSync('git', args, { encoding: 'utf-8' })
        .split('\0')
        .map((message) => message.trim())
        .filter(Boolean);
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
    const [command, value] = process.argv.slice(2);
    const messages = command === 'file' ? [readFileSync(value, 'utf-8')] : readMessages(value);
    const invalid = messages.filter((message) => !isValid(message));

    for (const message of invalid) console.error(`Not allowed: ${firstLine(message)}`);
    if (invalid.length) {
        console.error(`
Start the message with a type, such as "fix: serve SVG images" or "feat(dev): add --open".
  feat               a new feature: minor version
  fix, perf, revert  a change users get: patch version
  feat!, fix!        a breaking change: major version (minor before 1.0.0)
  no new version     ${Object.keys(TYPES)
      .filter((type) => !TYPES[type])
      .join(', ')}`);
        process.exit(1);
    }
}
