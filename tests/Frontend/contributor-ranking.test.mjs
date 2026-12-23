import assert from 'node:assert/strict';
import test from 'node:test';
import { contributionShare } from '../../resources/js/lib/contributor-ranking.ts';

test('shares include unlinked commits in the observed denominator', () => {
    assert.equal(contributionShare(10, 25), 40);
    assert.equal(contributionShare(0, 25), 0);
    assert.equal(contributionShare(25, 25), 100);
});

test('missing, invalid and impossible coverage cannot create a bar', () => {
    for (const observed of [null, 0, -1, NaN, Infinity, 1.5]) {
        assert.equal(contributionShare(1, observed), null);
    }

    for (const commits of [-1, NaN, Infinity, 1.5, 11]) {
        assert.equal(contributionShare(commits, 10), null);
    }
});
