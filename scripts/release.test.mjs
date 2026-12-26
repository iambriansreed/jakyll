import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isValid, nextVersion } from './commits.mjs';

test('messages that start with a known type are allowed', () => {
    for (const message of [
        'fix: serve SVG images',
        'feat(dev): add --open\n\nLonger text.',
        'feat!: drop Node 20',
        'fix(cli)!: rename a flag',
        'Merge branch "main" into feature',
        'Revert "feat: add --open"',
        '# a comment from an editor template\nfix: a thing',
    ])
        assert.ok(isValid(message), message);
});

test('any other message is refused', () => {
    for (const message of [
        '',
        'readme',
        'Fix: capital',
        'fix:no space',
        'fix: ',
        'feature: x',
        'fix (a): x',
    ])
        assert.ok(!isValid(message), message);
});

test('the biggest change decides the next version', () => {
    assert.equal(nextVersion('1.2.3', ['docs: a', 'chore: b', 'Merge branch x']), '1.2.3');
    assert.equal(nextVersion('1.2.3', ['fix: a', 'docs: b']), '1.2.4');
    assert.equal(nextVersion('1.2.3', ['fix: a', 'feat: b']), '1.3.0');
    assert.equal(nextVersion('1.2.3', ['feat: a', 'refactor!: b']), '2.0.0');
    assert.equal(nextVersion('1.2.3', ['fix: a\n\nBREAKING CHANGE: b']), '2.0.0');
    assert.equal(nextVersion('1.2.3', ['Revert "feat: a"']), '1.2.4');
});

test('before 1.0.0 a breaking change is a minor version', () => {
    assert.equal(nextVersion('0.7.2', ['feat!: a']), '0.8.0');
});

test('a message that broke the rule still counts as a patch', () => {
    assert.equal(nextVersion('1.2.3', ['oops']), '1.2.4');
});
