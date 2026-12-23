<?php

use App\Services\RepositoryContributors;

function contributorCommit(int $oid, mixed $login, string $date = '2026-12-21T12:00:00Z'): array
{
    return [
        'oid' => str_pad(dechex($oid), 40, '0', STR_PAD_LEFT),
        'committedDate' => $date,
        'author' => ['user' => $login === null ? null : ['login' => $login], 'email' => 'not-exposed@example.invalid'],
    ];
}

function contributorFixture(array $nodes, int $total, bool $next = false): array
{
    return ['defaultBranchRef' => [
        'name' => 'main',
        'target' => ['history' => [
            'nodes' => $nodes,
            'totalCount' => $total,
            'pageInfo' => ['hasNextPage' => $next],
        ]],
    ]];
}

test('ranks by observed primary authors, deduplicates and gives ties equal positions', function () {
    $result = RepositoryContributors::calculate(contributorFixture([
        contributorCommit(1, 'Beta'),
        contributorCommit(2, 'beta'),
        contributorCommit(3, 'Alpha', '2026-12-20T08:00:00Z'),
        contributorCommit(4, 'alpha'),
        contributorCommit(5, 'ci[bot]'),
        contributorCommit(6, null),
        contributorCommit(7, 'https://not-a-login.example'),
        contributorCommit(1, 'injected-duplicate'),
        ['oid' => '<bad>'],
    ], 1000, true));

    expect($result['contributors'])->toBe([
        ['login' => 'alpha', 'commits' => 2, 'rank' => 1],
        ['login' => 'beta', 'commits' => 2, 'rank' => 1],
        ['login' => 'ci[bot]', 'commits' => 1, 'rank' => 3],
    ])->and($result['total'])->toBe(1000)
        ->and($result['observed'])->toBe(7)
        ->and($result['linked'])->toBe(5)
        ->and($result['unlinked'])->toBe(2)
        ->and($result['duplicates'])->toBe(1)
        ->and($result['invalid'])->toBe(1)
        ->and($result['nodesRead'])->toBe(9)
        ->and($result['dated'])->toBe(7)
        ->and($result['oldest'])->toBe('2026-12-20T08:00:00Z')
        ->and($result['newest'])->toBe('2026-12-21T12:00:00Z')
        ->and($result['partial'])->toBeTrue();
    expect(json_encode($result))->not->toContain('not-exposed@example.invalid', 'injected-duplicate', 'not-a-login.example');
});

test('fully returned history is not confused with missing history or missing identities', function () {
    $complete = RepositoryContributors::calculate(contributorFixture([contributorCommit(1, null)], 1));
    expect($complete['observed'])->toBe(1)
        ->and($complete['linked'])->toBe(0)
        ->and($complete['unlinked'])->toBe(1)
        ->and($complete['partial'])->toBeFalse();
    $empty = RepositoryContributors::calculate(contributorFixture([], 0));
    expect($empty['observed'])->toBe(0)->and($empty['partial'])->toBeFalse();
    $missing = RepositoryContributors::calculate(['defaultBranchRef' => null]);
    expect($missing['observed'])->toBeNull()->and($missing['total'])->toBeNull()
        ->and($missing['partial'])->toBeTrue()->and($missing['contributors'])->toBe([]);
});

test('bounds hostile result size and date coverage, never trusts inconsistent counts', function () {
    $nodes = [];
    for ($i = 1; $i <= 110; $i++) {
        $nodes[] = contributorCommit($i, 'one', '2026-02-30T12:00:00Z');
    }
    $result = RepositoryContributors::calculate(contributorFixture($nodes, 10));
    expect($result['nodesRead'])->toBe(100)->and($result['observed'])->toBe(100)
        ->and($result['dated'])->toBe(0)->and($result['oldest'])->toBeNull()
        ->and($result['partial'])->toBeTrue();
    $malformed = RepositoryContributors::calculate(['defaultBranchRef' => ['target' => ['history' => ['nodes' => 'invalid']]]]);
    expect($malformed['nodesRead'])->toBeNull()->and($malformed['partial'])->toBeTrue();
});
