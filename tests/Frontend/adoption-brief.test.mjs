import assert from 'node:assert/strict';
import test from 'node:test';
import {
    adoptionCriteria,
    adoptionLicenseOptions,
    adoptionMarkdown,
    adoptionSharePath,
    decodeAdoptionPolicy,
    encodeAdoptionPolicy,
    illustrativePolicy,
    markdownText,
    repositoryPath,
} from '../../resources/js/lib/adoption-brief.ts';

const observedAt = '2026-12-20T12:00:00Z';
const evidence = {
    observedAt,
    archived: false,
    pushedAt: '2026-11-20T12:00:00Z',
    latestRelease: { publishedAt: '2026-11-20T12:00:00Z' },
    license: 'MIT',
};
const policy = {
    ...illustrativePolicy,
    pushDays: 30,
    releaseDays: 30,
    licenses: ['MIT'],
};
const subject = (overrides = {}) => ({
    path: 'demo/project',
    status: 'available',
    evidence: { ...evidence, ...overrides },
});
const statuses = (row, rule = policy) =>
    adoptionCriteria(row, rule).map((criterion) => criterion.status);

test('threshold date equality counts as meets; elapsed one millisecond over fails', () => {
    assert.deepEqual(statuses(subject()), ['met', 'met', 'met', 'met']);
    assert.deepEqual(
        statuses(subject({ pushedAt: '2026-11-20T11:59:59.999Z' })),
        ['met', 'notMet', 'met', 'met'],
    );
    assert.deepEqual(
        statuses(subject({ pushedAt: '2026-11-20T09:00:00-03:00' })),
        ['met', 'met', 'met', 'met'],
    );
    assert.match(adoptionCriteria(subject(), policy)[1].observation, /^30 dias/);
});

test('unavailable, missing, malformed and future evidence are unknown, not zero/failure', () => {
    assert.deepEqual(
        statuses(subject({ archived: null, pushedAt: null, latestRelease: null, license: 'NOASSERTION' })),
        ['unknown', 'unknown', 'unknown', 'unknown'],
    );

    for (const bad of ['garbage', '2026-02-30T12:00:00Z', '2026-12-21T00:00:00Z', '2026-12-20']) {
        assert.equal(statuses(subject({ pushedAt: bad }))[1], 'unknown');
    }

    assert.deepEqual(statuses(subject({ observedAt: null })), Array(4).fill('unknown'));

    for (const status of ['unavailable', 'deferred']) {
        const rows = adoptionCriteria({ ...subject(), status }, policy);
        assert.equal(rows.length, 4);
        assert.ok(rows.every((row) => row.status === 'unknown' && row.source === null));
    }
});

test('known violations are distinct from unknown and permissive presets do not claim legal safety', () => {
    assert.deepEqual(
        statuses(subject({ archived: true, license: 'GPL-3.0-only' })),
        ['notMet', 'met', 'met', 'notMet'],
    );

    for (const license of ['OTHER', null, 'unknown', 'https://malicious.example']) {
        assert.equal(statuses(subject({ license }))[3], 'unknown');
    }

    assert.equal(
        adoptionCriteria(subject(), {
            nonArchived: false,
            pushDays: null,
            releaseDays: null,
            licenses: [],
            observedIssueReply: false,
        }).length,
        0,
    );
});

test('response criterion recognizes positive partial observation but not absent/incomplete evidence', () => {
    const rule = { ...policy, observedIssueReply: true };
    const latest = (row) => adoptionCriteria(row, rule).at(-1).status;
    const health = {
        observedAt,
        windowDays: 90,
        responseResponded: 0,
        responseUnknown: 0,
        responseClassified: 3,
        issuesPartial: false,
        issuesInvalid: 0,
    };
    assert.equal(latest(subject()), 'unknown');
    assert.equal(latest(subject({ health })), 'notMet');
    assert.equal(latest(subject({ health: { ...health, issuesPartial: true } })), 'unknown');
    assert.equal(latest(subject({ health: { ...health, responseUnknown: 1 } })), 'unknown');
    assert.equal(latest(subject({ health: { ...health, responseClassified: 0 } })), 'unknown');
    assert.equal(latest(subject({ health: { ...health, responseResponded: 1, issuesPartial: true } })), 'met');
    assert.equal(latest(subject({ health: { ...health, responseResponded: 10 } })), 'unknown');
});

test('policy URL fragments round trip, reject malformed/unknown/duplicate values, and remain bounded', () => {
    for (const candidate of [policy, { ...policy, licenses: [...adoptionLicenseOptions] }]) {
        const encoded = encodeAdoptionPolicy(candidate);
        assert.ok(encoded.length <= 512);
        assert.deepEqual(decodeAdoptionPolicy(encoded), candidate);
    }

    for (const bad of [
        '',
        '#adoption?v=2&a=1&i=0',
        '#adoption?v=1&a=1&a=0&i=0',
        '#adoption?v=1&a=1&i=0&p=999999',
        '#adoption?v=1&a=1&i=0&r=',
        '#adoption?v=1&a=1&i=0&l=MIT,MIT',
        '#adoption?v=1&a=1&i=0&l=javascript%3Aalert',
        '#adoption?v=1&a=1&i=0&redirect=https://malicious.example',
        '#adoption?v=1&a=1&i=0&l=%',
        '#adoption?' + 'x'.repeat(512),
    ]) {
assert.equal(decodeAdoptionPolicy(bad), null);
}
});

test('share path retains analysis selection and reconstructs same-origin routes only', () => {
    const share = adoptionSharePath('compare', ['demo/project', 'demo/other'], policy, true, true);
    const url = new URL(share, 'https://repolux.example');
    assert.equal(url.pathname, '/compare');
    assert.deepEqual(url.searchParams.getAll('repos[]'), ['demo/project', 'demo/other']);
    assert.equal(url.searchParams.get('health'), '1');
    assert.equal(url.searchParams.get('radar'), '1');
    assert.deepEqual(decodeAdoptionPolicy(url.hash), policy);
    assert.equal(adoptionSharePath('repository', ['demo/project'], policy, false, false).split('#')[0], '/users/demo/project');
    assert.equal(adoptionSharePath('compare', ['demo/project', 'DEMO/PROJECT'], policy, false, false), null);

    for (const bad of ['//evil.example/project', 'demo/..', 'demo/project\n', 'demo/project?token=secret', 'demo/foo%2Fbar']) {
        assert.equal(repositoryPath(bad), null);
        assert.equal(adoptionSharePath('repository', [bad], policy, false, false), null);
    }
});

test('Markdown snapshots include 3 independent projects, evidence timestamps, unknowns and fixed sources', () => {
    const markdown = adoptionMarkdown([
        subject(),
        { ...subject({ archived: true }), path: 'demo/other' },
        { path: 'demo/missing', status: 'deferred', evidence: null },
    ], policy);
    assert.match(markdown, /## demo\/project/);
    assert.match(markdown, /## demo\/other/);
    assert.match(markdown, /## demo\/missing/);
    assert.match(markdown, /Não atende/);
    assert.match(markdown, /Evidência insuficiente/);
    assert.match(markdown, /2026-12-20T12:00:00.000Z/);
    assert.match(markdown, /\(https:\/\/github.com\/demo\/project\/releases\)/);
    assert.doesNotMatch(markdown, /https:\/\/github.com\/demo\/missing/);
});

test('untrusted markup and URLs do not enter exported Markdown or computed links', () => {
    const payload = '[click](javascript:alert(1)) <img src=x>\n# heading';
    const escaped = markdownText(payload);
    assert.doesNotMatch(escaped, /[[\]<>\n]/);
    // Numeric entities include literal #, never a Markdown heading because they are preceded by &.
    assert.ok(escaped.includes('&#91;'));
    const markdown = adoptionMarkdown(
        [
            subject({ license: payload, pushedAt: payload }),
            { path: 'demo/project](' + payload, status: 'available', evidence },
        ],
        policy,
    );
    assert.doesNotMatch(markdown, /javascript:|<img|# heading/);
    assert.ok(markdown.includes('Evidência insuficiente'));
});
