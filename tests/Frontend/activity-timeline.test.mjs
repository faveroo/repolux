import assert from 'node:assert/strict';
import test from 'node:test';

import {
    timelineBarHeight,
    timelineRows,
    timelineScale,
} from '../../resources/js/lib/activity-timeline.ts';

function sample() {
    const day = 86_400_000;
    let start = Date.parse('2026-09-23T12:30:00Z');

    return Array.from({ length: 13 }, (_, index) => {
        const end = start + (index === 0 ? 6 : 7) * day;
        const row = {
            start: new Date(start).toISOString().replace('.000Z', 'Z'),
            end: new Date(end).toISOString().replace('.000Z', 'Z'),
            created: 0,
            closed: 0,
            merged: 0,
        };
        start = end;

        return row;
    });
}

test('an empty valid sample differs from missing or malformed timeline data', () => {
    const rows = sample();
    assert.equal(timelineRows(rows, 'issues'), rows);
    assert.equal(timelineRows(null, 'issues'), null);
    assert.equal(timelineRows([], 'issues'), null);
    assert.equal(timelineRows(rows.slice(0, 12), 'issues'), null);
    assert.equal(timelineScale([rows, null], 'issues'), 1);
    rows[3].start = 'wrong';
    assert.equal(timelineRows(rows, 'issues'), null);
});

test('different projects share an integer chart scale; missing never invents a bar', () => {
    const a = sample();
    const b = sample();
    a[1].created = 3;
    b[9].merged = 12;
    const maximum = timelineScale([a, b, null], 'pulls');
    assert.equal(maximum, 12);
    assert.equal(timelineBarHeight(3, maximum, 120), 30);
    assert.equal(timelineBarHeight(12, maximum, 120), 120);
    assert.equal(timelineBarHeight(0, maximum, 120), 0);
    assert.equal(timelineBarHeight(NaN, maximum, 120), null);
    assert.equal(timelineBarHeight(3, 0, 120), null);
    assert.equal(timelineRows(b, 'issues'), null);
});

test('rejects impossible bucket counts and overlapping intervals', () => {
    const large = sample();
    large[0].created = 20;
    large[5].created = 11;
    assert.equal(timelineRows(large, 'pulls'), null);
    const finalized = sample();
    finalized[0].closed = 30;
    finalized[1].merged = 1;
    assert.equal(timelineRows(finalized, 'pulls'), null);
    const overlap = sample();
    overlap[4].start = overlap[3].start;
    assert.equal(timelineRows(overlap, 'pulls'), null);
});
