import assert from 'node:assert/strict';
import test from 'node:test';

import { nextAnalysisIndex } from '../../resources/js/lib/analysis-tabs.ts';
import {
    barPercent,
    comparisonScale,
    hasNoObservedIssueEvents,
    observedNumber,
} from '../../resources/js/lib/comparison-charts.ts';

test('screenshot scenario: equal observed 18 events versus 0, despite older issues read', () => {
    const pulsebeam = { opened: 18, closed: 18, issuesObserved: 18 };
    const vencilo = { opened: 0, closed: 0, issuesObserved: 3 };
    const maximum = comparisonScale([
        pulsebeam.opened,
        pulsebeam.closed,
        vencilo.opened,
        vencilo.closed,
    ]);

    assert.equal(maximum, 18);
    assert.equal(barPercent(pulsebeam.opened, maximum), 100);
    assert.equal(barPercent(vencilo.closed, maximum), 0);
    assert.equal(vencilo.issuesObserved, 3);
    assert.equal(
        hasNoObservedIssueEvents(vencilo.opened, vencilo.closed),
        true,
    );
    assert.equal(
        hasNoObservedIssueEvents(pulsebeam.opened, pulsebeam.closed),
        false,
    );
});

test('unavailable never becomes zero, even with three projects or all zero scales', () => {
    assert.equal(observedNumber(null), null);
    assert.equal(observedNumber(undefined), null);
    assert.equal(observedNumber(NaN), null);
    assert.equal(observedNumber(-1), null);
    assert.equal(observedNumber('0'), null);
    assert.equal(observedNumber(0), 0);
    assert.equal(comparisonScale([0, 0, null]), 1);
    assert.equal(barPercent(null, 1), null);
    assert.equal(barPercent(0, 1), 0);
    assert.equal(hasNoObservedIssueEvents(0, null), false);
    assert.equal(comparisonScale([null, undefined, NaN]), 1);
});

test('duration bars use the same scale and percentages always use 100', () => {
    assert.equal(comparisonScale([2.5, null, 5]), 5);
    assert.equal(barPercent(2.5, 5), 50);
    assert.equal(barPercent(null, 5), null);
    assert.equal(comparisonScale([100, null, 0], 100), 100);
    assert.equal(barPercent(100, 100), 100);
    assert.equal(barPercent(75, 100), 75);
    assert.equal(barPercent(0, 100), 0);
    assert.equal(barPercent(1, 0), null);
});

test('analysis tabs support left, right, Home and End, with boundary wrapping', () => {
    assert.equal(nextAnalysisIndex('ArrowRight', 0, 4), 1);
    assert.equal(nextAnalysisIndex('ArrowRight', 3, 4), 0);
    assert.equal(nextAnalysisIndex('ArrowLeft', 0, 4), 3);
    assert.equal(nextAnalysisIndex('ArrowLeft', 2, 4), 1);
    assert.equal(nextAnalysisIndex('Home', 3, 4), 0);
    assert.equal(nextAnalysisIndex('End', 0, 4), 3);
    assert.equal(nextAnalysisIndex('Tab', 2, 4), null);
    assert.equal(nextAnalysisIndex('ArrowRight', 0, 0), null);
});
