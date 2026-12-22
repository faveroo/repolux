<?php

use App\Services\ContributionRadar;

test('radar calculates observed response and acceptance using only eligible bounded samples', function () {
    $user = fn (string $login) => ['login' => $login, '__typename' => 'User'];
    $page = fn (array $nodes, bool $partial = false) => ['nodes' => $nodes, 'pageInfo' => ['hasNextPage' => $partial]];
    $pull = fn (array $overrides = []) => array_replace([
        'createdAt' => '2026-12-01T00:00:00Z',
        'state' => 'OPEN',
        'author' => $user('author'),
        'comments' => $page([]),
        'reviews' => $page([]),
    ], $overrides);
    $data = [
        'radarPulls' => $page([
            $pull([
                'state' => 'MERGED',
                'mergedAt' => '2026-12-03T00:00:00Z',
                'comments' => $page([
                    ['createdAt' => '2026-12-01T01:00:00Z', 'author' => $user('AUTHOR')],
                    ['createdAt' => '2026-12-01T08:00:00Z', 'author' => $user('commenter')],
                ]),
                'reviews' => $page([['submittedAt' => '2026-12-01T04:00:00Z', 'state' => 'APPROVED', 'author' => $user('reviewer')]]),
            ]),
            $pull([
                'state' => 'CLOSED',
                'closedAt' => '2026-12-05T00:00:00Z',
                'comments' => $page([['createdAt' => '2026-12-01T12:00:00Z', 'author' => $user('reviewer')]], true),
            ]),
            $pull(['comments' => $page([['createdAt' => '2026-12-01T03:00:00Z', 'author' => ['login' => 'robot', '__typename' => 'Bot']]])]),
            $pull(['reviews' => $page([null])]),
            $pull(['author' => ['login' => 'robot', '__typename' => 'Bot']]),
            $pull(['createdAt' => '2026-01-01T00:00:00Z']),
        ], true) + ['totalCount' => 100],
        'hasIssuesEnabled' => true,
        'radarStarterIssues' => $page([
            ['number' => 1, 'title' => 'Fix docs', 'state' => 'OPEN'],
        ], true) + ['totalCount' => 12],
    ];
    $result = ContributionRadar::calculate($data, strtotime('2026-12-22T00:00:00Z'));
    expect($result['pullsObserved'])->toBe(6)
        ->and($result['pullsPartial'])->toBeTrue()
        ->and($result['authorsExcluded'])->toBe(1)
        ->and($result['acceptancePercent'])->toBe(50.0)
        ->and($result['responseMedianHours'])->toBe(8.0)
        ->and($result['responded'])->toBe(2)
        ->and($result['responseLimited'])->toBe(1)
        ->and($result['unanswered'])->toBe(1)
        ->and($result['responseUnknown'])->toBe(1)
        ->and($result['starterTotal'])->toBe(12)
        ->and($result['starterPartial'])->toBeTrue()
        ->and($result['starterIssues'])->toBe([['number' => 1, 'title' => 'Fix docs']]);
    expect(json_encode($result))->not->toContain('reviewer')->not->toContain('commenter');
});

test('radar distinguishes missing data, disabled issues and completed empty observations', function () {
    $now = strtotime('2026-12-22T00:00:00Z');
    $missing = ContributionRadar::calculate([], $now);
    expect($missing['unanswered'])->toBeNull()
        ->and($missing['acceptancePercent'])->toBeNull()
        ->and($missing['starterTotal'])->toBeNull();
    $empty = ['totalCount' => 0, 'nodes' => [], 'pageInfo' => ['hasNextPage' => false]];
    $result = ContributionRadar::calculate([
        'radarPulls' => $empty,
        'radarStarterIssues' => $empty,
        'hasIssuesEnabled' => true,
    ], $now);
    expect($result['pullsObserved'])->toBe(0)
        ->and($result['unanswered'])->toBe(0)
        ->and($result['responseMedianHours'])->toBeNull()
        ->and($result['starterTotal'])->toBe(0);
    expect(ContributionRadar::calculate(['radarStarterIssues' => $empty, 'hasIssuesEnabled' => false], $now)['starterTotal'])->toBeNull();
});
