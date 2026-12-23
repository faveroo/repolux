<?php

use App\Services\ContributionRadar;
use App\Services\RepositoryHealth;

test('issue timeline partitions the exact UTC window using independent creation and closure dates', function () {
    $now = strtotime('2026-12-22T12:30:00Z');
    $day = 86400;
    $date = fn (int $days, int $seconds = 0) => gmdate('Y-m-d\TH:i:s\Z', $now - $days * $day + $seconds);
    $nodes = [
        ['createdAt' => $date(90), 'state' => 'OPEN'],
        ['createdAt' => $date(90, -1), 'state' => 'CLOSED', 'closedAt' => $date(84)],
        ['createdAt' => $date(84), 'state' => 'CLOSED', 'closedAt' => $date(0)],
        ['createdAt' => $date(0), 'state' => 'OPEN'],
        // A reopened record counts only creation, not former closure.
        ['createdAt' => $date(3), 'state' => 'OPEN', 'closedAt' => $date(2)],
    ];
    $result = RepositoryHealth::calculate([
        'healthIssues' => ['totalCount' => 100, 'pageInfo' => ['hasNextPage' => true], 'nodes' => $nodes],
    ], $now);
    $buckets = $result['timeline'];

    expect($buckets)->toHaveCount(13)
        ->and($buckets[0]['start'])->toBe(gmdate('c', $now - 90 * $day))
        ->and($buckets[0]['end'])->toBe($buckets[1]['start'])
        ->and($buckets[0]['created'])->toBe(1)
        ->and($buckets[0]['closed'])->toBe(0)
        ->and($buckets[1]['created'])->toBe(1)
        ->and($buckets[1]['closed'])->toBe(1)
        ->and($buckets[12]['created'])->toBe(2)
        ->and($buckets[12]['closed'])->toBe(1)
        ->and($buckets[12]['end'])->toBe(gmdate('c', $now))
        ->and(array_sum(array_column($buckets, 'created')))->toBe($result['opened'])
        ->and(array_sum(array_column($buckets, 'closed')))->toBe($result['closed'])
        ->and($result['issuesPartial'])->toBeTrue()
        ->and(array_sum(array_column($buckets, 'merged')))->toBe(0);
});

test('pull timeline follows the radar eligibility cohort and separates merge from close', function () {
    $now = strtotime('2026-12-22T12:30:00Z');
    $day = 86400;
    $date = fn (int $days) => gmdate('Y-m-d\TH:i:s\Z', $now - $days * $day);
    $base = [
        'state' => 'OPEN',
        'createdAt' => $date(90),
        'author' => ['__typename' => 'User', 'login' => 'known'],
        'comments' => ['nodes' => [], 'pageInfo' => ['hasNextPage' => false]],
        'reviews' => ['nodes' => [], 'pageInfo' => ['hasNextPage' => false]],
    ];
    $nodes = [
        $base,
        array_replace($base, ['createdAt' => $date(91), 'state' => 'MERGED', 'mergedAt' => $date(0)]),
        array_replace($base, ['createdAt' => $date(84), 'state' => 'CLOSED', 'closedAt' => $date(83)]),
        array_replace($base, ['createdAt' => $date(0), 'author' => ['__typename' => 'Bot', 'login' => 'robot']]),
        array_replace($base, ['createdAt' => $date(-1)]),
    ];
    $result = ContributionRadar::calculate([
        'radarPulls' => ['totalCount' => count($nodes), 'pageInfo' => ['hasNextPage' => false], 'nodes' => $nodes],
    ], $now);
    $buckets = $result['timeline'];

    expect($buckets)->toHaveCount(13)
        ->and($buckets[0]['created'])->toBe(1)
        ->and($buckets[1]['created'])->toBe(1)
        ->and($buckets[1]['closed'])->toBe(1)
        ->and($buckets[12]['created'])->toBe(0)
        ->and($buckets[12]['merged'])->toBe(1)
        ->and(array_sum(array_column($buckets, 'created')))->toBe($result['eligibleRecent'])
        ->and(array_sum(array_column($buckets, 'closed')))->toBe($result['closedWithoutMerge'])
        ->and(array_sum(array_column($buckets, 'merged')))->toBe($result['merged'])
        ->and($result['authorsExcluded'])->toBe(1)
        ->and($result['invalidPulls'])->toBe(1)
        ->and($result['pullsPartial'])->toBeTrue();
    expect(json_encode($buckets))->not->toContain('known')->not->toContain('robot');
});

test('missing activity is unavailable while valid empty samples have observed zero counts', function () {
    $now = strtotime('2026-12-22T12:30:00Z');
    $empty = ['totalCount' => 0, 'pageInfo' => ['hasNextPage' => false], 'nodes' => []];
    $invalid = ['totalCount' => 1, 'pageInfo' => ['hasNextPage' => false], 'nodes' => [['state' => 'CLOSED']]];

    expect(RepositoryHealth::calculate([], $now)['timeline'])->toBeNull()
        ->and(RepositoryHealth::calculate(['healthIssues' => $invalid], $now)['timeline'])->toBeNull()
        ->and(ContributionRadar::calculate([], $now)['timeline'])->toBeNull()
        ->and(ContributionRadar::calculate(['radarPulls' => $invalid], $now)['timeline'])->toBeNull();

    foreach ([
        RepositoryHealth::calculate(['healthIssues' => $empty], $now)['timeline'],
        ContributionRadar::calculate(['radarPulls' => $empty], $now)['timeline'],
    ] as $buckets) {
        expect($buckets)->toHaveCount(13)
            ->and(array_sum(array_column($buckets, 'created')))->toBe(0)
            ->and(array_sum(array_column($buckets, 'closed')))->toBe(0)
            ->and(array_sum(array_column($buckets, 'merged')))->toBe(0);
    }
});
