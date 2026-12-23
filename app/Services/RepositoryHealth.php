<?php

namespace App\Services;

/**
 * Aggregate bounded public observations only. Never return contributor identities.
 */
final class RepositoryHealth
{
    /**
     * @param  array<string, mixed>  $repo
     * @return array<string, mixed>
     */
    public static function calculate(array $repo, int $now): array
    {
        $cutoff = $now - 90 * 86400;
        $timeline = new ActivityTimeline($now);
        $issues = self::nodes($repo['healthIssues'] ?? null, 30);
        $opened = $closed = $responded = $noResponse = $unknownResponse = 0;
        $durations = [];
        $invalidIssues = $olderIssues = 0;

        foreach ($issues as $issue) {
            $state = $issue['state'] ?? null;
            $created = self::date($issue['createdAt'] ?? null);
            $closure = self::date($issue['closedAt'] ?? null);
            if ($created === null || $created > $now || ! in_array($state, ['OPEN', 'CLOSED'], true)
                || ($state === 'CLOSED' && ($closure === null || $closure < $created || $closure > $now))) {
                $invalidIssues++;

                continue;
            }
            if ($created >= $cutoff) {
                $opened++;
                $timeline->record('created', $created);
                $response = self::response($issue);
                if ($response === true) {
                    $responded++;
                } elseif ($response === false) {
                    $noResponse++;
                } else {
                    $unknownResponse++;
                }
            } else {
                $olderIssues++;
            }
            if ($state === 'CLOSED' && $closure >= $cutoff) {
                $closed++;
                $timeline->record('closed', $closure);
                if (($issue['stateReason'] ?? null) === 'COMPLETED') {
                    $durations[] = ($closure - $created) / 86400;
                }
            }
        }

        $issueConnection = $repo['healthIssues'] ?? null;
        $rawIssueNodes = data_get($issueConnection, 'nodes');
        $hasIssuePage = self::hasNodes($issueConnection) && is_array($rawIssueNodes) && count($rawIssueNodes) <= 30;
        $hasIssues = $hasIssuePage && $invalidIssues === 0;
        $classified = $responded + $noResponse;
        $totalIssues = data_get($issueConnection, 'totalCount');
        $commitConnection = data_get($repo, 'healthBranch.target.history');
        $commits = self::nodes($commitConnection, 50);
        $observedCommits = 0;
        $authors = [];
        foreach ($commits as $commit) {
            $when = self::date($commit['committedDate'] ?? null);
            if ($when === null || $when < $cutoff || $when > $now) {
                continue;
            }
            $observedCommits++;
            $login = data_get($commit, 'author.user.login');
            if (is_string($login) && $login !== '' && ! str_ends_with(strtolower($login), '[bot]')) {
                $login = strtolower($login);
                $authors[$login] = ($authors[$login] ?? 0) + 1;
            }
        }
        $identified = array_sum($authors);
        rsort($authors);
        $concentration = null;
        $accumulated = 0;
        foreach ($authors as $index => $count) {
            $accumulated += $count;
            if ($accumulated * 2 >= $identified) {
                $concentration = $index + 1;
                break;
            }
        }

        $releaseConnection = $repo['healthReleases'] ?? null;
        $releases = [];
        foreach (self::nodes($releaseConnection, 10) as $release) {
            $published = self::date($release['publishedAt'] ?? null);
            if (($release['isDraft'] ?? null) === false && ($release['isPrerelease'] ?? null) === false && $published !== null && $published <= $now) {
                $releases[] = $published;
            }
        }
        rsort($releases);
        $intervals = [];
        for ($i = 1; $i < count($releases); $i++) {
            $intervals[] = ($releases[$i - 1] - $releases[$i]) / 86400;
        }

        return [
            'windowDays' => 90,
            'observedAt' => gmdate('c', $now),
            'issuesObserved' => $hasIssues ? count($issues) : null,
            'issuesRead' => $hasIssuePage ? count($issues) : null,
            'issuesCreatedRecent' => $hasIssuePage ? $opened : null,
            'issuesCreatedOlder' => $hasIssuePage ? $olderIssues : null,
            'issuesInvalid' => $hasIssuePage ? $invalidIssues : null,
            'issuesTotal' => is_int($totalIssues) ? $totalIssues : null,
            'issuesPartial' => ! $hasIssues || data_get($issueConnection, 'pageInfo.hasNextPage') !== false || ! is_int($totalIssues) || $totalIssues !== count($issues),
            'opened' => $hasIssues ? $opened : null,
            'closed' => $hasIssues ? $closed : null,
            'net' => $hasIssues ? $opened - $closed : null,
            'timeline' => $hasIssues ? $timeline->buckets() : null,
            'resolutionMedianDays' => self::median($durations),
            'resolvedSample' => count($durations),
            'noResponsePercent' => $classified > 0 ? round(100 * $noResponse / $classified, 1) : null,
            'responseResponded' => $hasIssuePage ? $responded : null,
            'responseUnanswered' => $hasIssuePage ? $noResponse : null,
            'responseClassified' => $classified,
            'responseUnknown' => $unknownResponse,
            'commitsObserved' => self::hasNodes($commitConnection) ? $observedCommits : null,
            'commitsIdentified' => $identified,
            'commitsPartial' => data_get($commitConnection, 'pageInfo.hasNextPage') !== false,
            'contributorsForHalf' => $concentration,
            'releaseSample' => count($releases),
            'releaseMedianDays' => self::median($intervals),
            'releasesPartial' => data_get($releaseConnection, 'pageInfo.hasNextPage') !== false,
        ];
    }

    /** @param  array<string, mixed>  $issue */
    private static function response(array $issue): ?bool
    {
        $author = data_get($issue, 'author.login');
        $comments = $issue['comments'] ?? null;
        $rawComments = data_get($comments, 'nodes');
        if (! is_string($author) || $author === '' || ! self::hasNodes($comments) || ! is_array($rawComments) || count($rawComments) > 5) {
            return null;
        }
        $unknown = false;
        foreach (self::nodes($comments, 5) as $comment) {
            $login = data_get($comment, 'author.login');
            $type = data_get($comment, 'author.__typename');
            if (! is_string($login) || $login === '' || ! is_string($type)) {
                $unknown = true;

                continue;
            }
            if ($type === 'User' && strcasecmp($login, $author) !== 0 && ! str_ends_with(strtolower($login), '[bot]')) {
                return true;
            }
            if (! in_array($type, ['User', 'Bot'], true)) {
                $unknown = true;
            }
        }

        return ! $unknown && data_get($comments, 'pageInfo.hasNextPage') === false ? false : null;
    }

    private static function hasNodes(mixed $connection): bool
    {
        if (! is_array($connection) || ! is_array($connection['nodes'] ?? null)) {
            return false;
        }
        foreach ($connection['nodes'] as $node) {
            if (! is_array($node)) {
                return false;
            }
        }

        return true;
    }

    /** @return list<array<string, mixed>> */
    private static function nodes(mixed $connection, int $limit): array
    {
        if (! is_array($connection) || ! is_array($connection['nodes'] ?? null) || ! self::hasNodes($connection)) {
            return [];
        }
        $nodes = [];
        foreach (array_slice($connection['nodes'], 0, $limit) as $node) {
            if (is_array($node)) {
                $nodes[] = $node;
            }
        }

        return $nodes;
    }

    private static function date(mixed $value): ?int
    {
        if (! is_string($value) || ! preg_match('/\A\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\z/D', $value)) {
            return null;
        }
        $timestamp = strtotime($value);

        return $timestamp === false || gmdate('Y-m-d\\TH:i:s\\Z', $timestamp) !== $value ? null : $timestamp;
    }

    /** @param  list<float|int>  $values */
    private static function median(array $values): ?float
    {
        if ($values === []) {
            return null;
        }
        sort($values);
        $middle = intdiv(count($values), 2);

        return round(count($values) % 2 === 1 ? $values[$middle] : ($values[$middle - 1] + $values[$middle]) / 2, 1);
    }
}
