import assert from 'node:assert/strict';
import test from 'node:test';

import {
    assignmentStatus,
    filterStarterIssues,
} from '../../resources/js/lib/starter-issues.ts';

const sample = [
    {
        number: 1,
        title: 'A',
        updatedAt: '2026-12-01',
        assigneeCount: 0,
        commentCount: 4,
    },
    {
        number: 2,
        title: 'B',
        updatedAt: null,
        assigneeCount: 2,
        commentCount: null,
    },
    {
        number: 3,
        title: 'C',
        updatedAt: '2026-12-21',
        assigneeCount: null,
        commentCount: 0,
    },
    { number: 4, title: 'D', updatedAt: 'invalid', commentCount: 7 },
];

const numbers = (issues) => issues.map((issue) => issue.number);

test('assignment filtering distinguishes known zero from unknown metadata', () => {
    assert.deepEqual(
        numbers(filterStarterIssues(sample, 'unassigned', 'sample')),
        [1],
    );
    assert.deepEqual(
        numbers(filterStarterIssues(sample, 'assigned', 'sample')),
        [2],
    );
    assert.deepEqual(
        numbers(filterStarterIssues(sample, 'unknown', 'sample')),
        [3, 4],
    );
    assert.equal(assignmentStatus({ assigneeCount: -1 }), 'unknown');
    assert.equal(assignmentStatus({ assigneeCount: '0' }), 'unknown');
});

test('sample sorting places unknown observations last and retains source order on ties', () => {
    assert.deepEqual(
        numbers(filterStarterIssues(sample, 'all', 'updated')),
        [3, 1, 2, 4],
    );
    assert.deepEqual(
        numbers(filterStarterIssues(sample, 'all', 'comments')),
        [4, 1, 3, 2],
    );
    assert.deepEqual(
        numbers(filterStarterIssues(sample, 'all', 'sample')),
        [1, 2, 3, 4],
    );
    assert.deepEqual(numbers(sample), [1, 2, 3, 4]);
});

test('no matching rows means an empty sample, never a repository-wide conclusion', () => {
    assert.deepEqual(
        filterStarterIssues(sample.slice(2), 'unassigned', 'updated'),
        [],
    );
});
