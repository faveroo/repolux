<?php

use App\Services\RepositoryHealth;

test('repository health uses a 90-day window and excludes ambiguous or non-human responses', function () {
    $human = fn (string $login) => ['login' => $login, '__typename' => 'User'];
    $issue = fn (array $override) => array_replace([
        'createdAt' => '2026-12-01T00:00:00Z',
        'state' => 'OPEN',
        'author' => $human('author'),
        'comments' => ['nodes' => [], 'pageInfo' => ['hasNextPage' => false]],
    ], $override);
    $result = RepositoryHealth::calculate([
        'healthIssues' => [
            'totalCount' => 100,
            'pageInfo' => ['hasNextPage' => true],
            'nodes' => [
                $issue([
                    'state' => 'CLOSED',
                    'closedAt' => '2026-12-03T00:00:00Z',
                    'stateReason' => 'COMPLETED',
                    'comments' => ['nodes' => [['author' => $human('another')]], 'pageInfo' => ['hasNextPage' => true]],
                ]),
                $issue([
                    'state' => 'CLOSED',
                    'closedAt' => '2026-12-07T00:00:00Z',
                    'stateReason' => 'COMPLETED',
                    'comments' => ['nodes' => [['author' => $human('author')], ['author' => ['login' => 'robot', '__typename' => 'Bot']]], 'pageInfo' => ['hasNextPage' => false]],
                ]),
                $issue([
                    'state' => 'CLOSED',
                    'closedAt' => '2026-12-02T00:00:00Z',
                    'stateReason' => 'NOT_PLANNED',
                    'comments' => ['nodes' => [], 'pageInfo' => ['hasNextPage' => true]],
                ]),
                $issue(['createdAt' => '2026-01-01T00:00:00Z']),
            ],
        ],
        'healthBranch' => ['target' => ['history' => [
            'pageInfo' => ['hasNextPage' => true],
            'nodes' => array_map(fn ($login) => [
                'committedDate' => '2026-12-01T00:00:00Z',
                'author' => ['user' => $login === null ? null : ['login' => $login]],
            ], ['alice', 'alice', 'bob', null]),
        ]]],
        'healthReleases' => [
            'pageInfo' => ['hasNextPage' => false],
            'nodes' => [
                ['publishedAt' => '2026-12-01T00:00:00Z', 'isDraft' => false, 'isPrerelease' => false],
                ['publishedAt' => '2026-11-21T00:00:00Z', 'isDraft' => false, 'isPrerelease' => false],
                ['publishedAt' => '2026-11-25T00:00:00Z', 'isDraft' => false, 'isPrerelease' => true],
            ],
        ],
    ], strtotime('2026-12-22T00:00:00Z'));
    expect($result['opened'])->toBe(3)
        ->and($result['issuesRead'])->toBe(4)
        ->and($result['issuesCreatedRecent'])->toBe(3)
        ->and($result['issuesCreatedOlder'])->toBe(1)
        ->and($result['issuesInvalid'])->toBe(0)
        ->and($result['responseResponded'])->toBe(1)
        ->and($result['responseUnanswered'])->toBe(1)
        ->and($result['closed'])->toBe(3)
        ->and($result['net'])->toBe(0)
        ->and($result['issuesPartial'])->toBeTrue()
        ->and($result['resolutionMedianDays'])->toBe(4.0)
        ->and($result['resolvedSample'])->toBe(2)
        ->and($result['noResponsePercent'])->toBe(50.0)
        ->and($result['responseClassified'])->toBe(2)
        ->and($result['responseUnknown'])->toBe(1)
        ->and($result['commitsIdentified'])->toBe(3)
        ->and($result['commitsObserved'])->toBe(4)
        ->and($result['contributorsForHalf'])->toBe(1)
        ->and($result['releaseMedianDays'])->toBe(10.0);
});

test('missing evidence is not an observed zero', function () {
    $result = RepositoryHealth::calculate([], strtotime('2026-12-22T00:00:00Z'));
    expect($result['opened'])->toBeNull()
        ->and($result['noResponsePercent'])->toBeNull()
        ->and($result['contributorsForHalf'])->toBeNull()
        ->and($result['releaseMedianDays'])->toBeNull()
        ->and($result['commitsObserved'])->toBeNull();
});

test('incomplete issue observation cannot assert zero flow', function () {
    $health = RepositoryHealth::calculate([
        'healthIssues' => [
            'totalCount' => 1,
            'nodes' => [['state' => 'CLOSED', 'createdAt' => null]],
            'pageInfo' => ['hasNextPage' => false],
        ],
    ], strtotime('2026-12-22T00:00:00Z'));
    expect($health['opened'])->toBeNull()
        ->and($health['net'])->toBeNull()
        ->and($health['issuesPartial'])->toBeTrue();
});

test('read issue coverage partitions dates and invalid records without promising complete event flow', function () {
    $page = ['totalCount' => 4, 'pageInfo' => ['hasNextPage' => false], 'nodes' => [
        ['createdAt' => '2026-12-01T00:00:00Z', 'state' => 'OPEN'],
        ['createdAt' => '2026-01-01T00:00:00Z', 'state' => 'CLOSED', 'closedAt' => '2026-12-10T00:00:00Z', 'stateReason' => 'COMPLETED'],
        ['createdAt' => '2026-12-01T00:00:00Z', 'state' => 'CLOSED', 'closedAt' => '2026-11-30T00:00:00Z'],
        ['createdAt' => '2027-01-01T00:00:00Z', 'state' => 'OPEN'],
    ]];
    $result = RepositoryHealth::calculate(['healthIssues' => $page], strtotime('2026-12-22T00:00:00Z'));
    expect($result['issuesRead'])->toBe(4)
        ->and($result['issuesCreatedRecent'])->toBe(1)
        ->and($result['issuesCreatedOlder'])->toBe(1)
        ->and($result['issuesInvalid'])->toBe(2)
        ->and($result['opened'])->toBeNull()
        ->and($result['closed'])->toBeNull()
        ->and($result['net'])->toBeNull()
        ->and($result['responseResponded'])->toBe(0)
        ->and($result['responseUnanswered'])->toBe(0)
        ->and($result['responseUnknown'])->toBe(1)
        ->and($result['resolvedSample'])->toBe(1);
});
