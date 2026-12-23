<?php

use App\Services\ContributionRadar;

test('starter and help samples retain independent label counts and only allowed metadata', function () {
    $now = strtotime('2026-12-22T00:00:00Z');
    $issue = fn (array $overrides = []) => array_replace([
        'number' => 11,
        'title' => 'Fix docs',
        'state' => 'OPEN',
        'updatedAt' => '2026-12-20T00:00:00Z',
        'assignees' => ['totalCount' => 0, 'nodes' => [['login' => 'private-fixture-user']]],
        'comments' => ['totalCount' => 0],
    ], $overrides);
    $result = ContributionRadar::calculate([
        'hasIssuesEnabled' => true,
        'radarStarterIssues' => [
            'totalCount' => 12,
            'nodes' => [$issue()],
            'pageInfo' => ['hasNextPage' => true],
        ],
        'radarHelpIssues' => [
            'totalCount' => 2,
            'nodes' => [$issue(), $issue([
                'number' => 12,
                'assignees' => ['totalCount' => 2],
                'comments' => ['totalCount' => 5],
            ])],
            'pageInfo' => ['hasNextPage' => false],
        ],
    ], $now);
    expect($result['starterTotal'])->toBe(12)
        ->and($result['starterPartial'])->toBeTrue()
        ->and($result['helpTotal'])->toBe(2)
        ->and($result['helpPartial'])->toBeFalse()
        ->and($result['starterIssues'][0])->toBe([
            'number' => 11,
            'title' => 'Fix docs',
            'updatedAt' => '2026-12-20T00:00:00Z',
            'assigneeCount' => 0,
            'commentCount' => 0,
        ])
        ->and($result['helpIssues'][0])->toBe($result['starterIssues'][0])
        ->and($result['helpIssues'][1]['assigneeCount'])->toBe(2)
        ->and($result['helpIssues'][1]['commentCount'])->toBe(5);
    expect(json_encode($result))->not->toContain('private-fixture-user');
});

test('invalid optional metadata remains unknown without removing a valid open issue', function () {
    $result = ContributionRadar::calculate([
        'hasIssuesEnabled' => true,
        'radarStarterIssues' => [
            'totalCount' => 1,
            'nodes' => [[
                'number' => 4, 'title' => 'Synthetic issue', 'state' => 'OPEN',
                'updatedAt' => '2027-01-01T00:00:00Z',
                'assignees' => ['totalCount' => -1],
                'comments' => ['totalCount' => '0'],
            ]],
            'pageInfo' => ['hasNextPage' => false],
        ],
        'radarHelpIssues' => ['totalCount' => 0, 'nodes' => [], 'pageInfo' => ['hasNextPage' => false]],
    ], strtotime('2026-12-22T00:00:00Z'));
    expect($result['starterTotal'])->toBe(1)
        ->and($result['starterIssues'][0]['updatedAt'])->toBeNull()
        ->and($result['starterIssues'][0]['assigneeCount'])->toBeNull()
        ->and($result['starterIssues'][0]['commentCount'])->toBeNull()
        ->and($result['helpTotal'])->toBe(0);
});

test('malformed label samples remain unknown and do not contaminate the other label', function () {
    $issue = ['number' => 5, 'title' => 'A', 'state' => 'OPEN'];
    $now = strtotime('2026-12-22T00:00:00Z');
    $valid = ['totalCount' => 0, 'nodes' => [], 'pageInfo' => ['hasNextPage' => false]];
    $result = ContributionRadar::calculate([
        'hasIssuesEnabled' => true,
        'radarStarterIssues' => $valid,
        'radarHelpIssues' => ['totalCount' => 2, 'nodes' => [$issue, $issue], 'pageInfo' => ['hasNextPage' => false]],
    ], $now);
    expect($result['starterTotal'])->toBe(0)
        ->and($result['helpTotal'])->toBeNull()
        ->and($result['helpPartial'])->toBeTrue()
        ->and($result['helpIssues'])->toBe([]);
    $disabled = ContributionRadar::calculate([
        'hasIssuesEnabled' => false,
        'radarStarterIssues' => $valid,
        'radarHelpIssues' => $valid,
    ], $now);
    expect($disabled['starterTotal'])->toBeNull()
        ->and($disabled['helpTotal'])->toBeNull();
});
