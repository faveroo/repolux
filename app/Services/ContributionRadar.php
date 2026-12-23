<?php

namespace App\Services;

/**
 * Bounded observations of public contribution activity; author identities stay server-side.
 */
final class ContributionRadar
{
    /**
     * @param  array<string, mixed>  $repo
     * @return array<string, mixed>
     */
    public static function calculate(array $repo, int $now): array
    {
        $cutoff = $now - 90 * 86400;
        $timeline = new ActivityTimeline($now);
        $pulls = self::page($repo['radarPulls'] ?? null, 30);
        $totalPulls = data_get($repo, 'radarPulls.totalCount');
        $merged = $closed = $excluded = $invalid = $unanswered = $unknown = $limitedResponses = 0;
        $responseHours = [];
        $eligibleRecent = $eligibleOlder = 0;

        foreach ($pulls['nodes'] ?? [] as $pull) {
            $state = $pull['state'] ?? null;
            $created = self::date($pull['createdAt'] ?? null);
            $ended = self::date(($state === 'MERGED' ? $pull['mergedAt'] ?? null : $pull['closedAt'] ?? null));
            if ($created === null || $created > $now || ! in_array($state, ['OPEN', 'MERGED', 'CLOSED'], true)
                || ($state !== 'OPEN' && ($ended === null || $ended < $created || $ended > $now))) {
                $invalid++;

                continue;
            }
            $author = self::knownUser($pull['author'] ?? null);
            if ($author === null) {
                $excluded++;

                continue;
            }
            if ($ended !== null && $ended >= $cutoff) {
                if ($state === 'MERGED') {
                    $merged++;
                    $timeline->record('merged', $ended);
                } elseif ($state === 'CLOSED') {
                    $closed++;
                    $timeline->record('closed', $ended);
                }
            }
            if ($created < $cutoff) {
                $eligibleOlder++;

                continue;
            }
            $eligibleRecent++;
            $timeline->record('created', $created);
            $response = self::firstResponse($pull, $author, $created, $now);
            if ($response['seconds'] !== null) {
                $responseHours[] = $response['seconds'] / 3600;
                if (! $response['complete']) {
                    $limitedResponses++;
                }
            } elseif ($response['complete']) {
                $unanswered++;
            } else {
                $unknown++;
            }
        }

        $endedCount = $merged + $closed;
        $starters = self::page($repo['radarStarterIssues'] ?? null, 10);
        $starterTotal = data_get($repo, 'radarStarterIssues.totalCount');
        $starterIssues = [];
        $starterAvailable = false;
        if (($repo['hasIssuesEnabled'] ?? null) === true && $starters !== null && is_int($starterTotal) && $starterTotal >= 0) {
            $starterAvailable = true;
            foreach ($starters['nodes'] as $issue) {
                $number = $issue['number'] ?? null;
                $title = $issue['title'] ?? null;
                if (! is_int($number) || $number < 1 || ! is_string($title) || $title === '' || ($issue['state'] ?? null) !== 'OPEN') {
                    $starterAvailable = false;

                    break;
                }
                $starterIssues[] = ['number' => $number, 'title' => mb_strcut($title, 0, 240, 'UTF-8')];
            }
            if ($starterTotal < count($starterIssues) || (! $starters['partial'] && $starterTotal !== count($starterIssues))) {
                $starterAvailable = false;
            }
        }

        return [
            'windowDays' => 90,
            'observedAt' => gmdate('c', $now),
            'pullsObserved' => $pulls === null ? null : count($pulls['nodes']),
            'pullsTotal' => is_int($totalPulls) ? $totalPulls : null,
            'pullsPartial' => $pulls === null || $pulls['partial'] || $invalid > 0 || ! is_int($totalPulls) || $totalPulls !== count($pulls['nodes']),
            'authorsExcluded' => $pulls === null ? null : $excluded,
            'eligibleRecent' => $pulls === null ? null : $eligibleRecent,
            'eligibleOlder' => $pulls === null ? null : $eligibleOlder,
            'finalizedRecent' => $pulls === null ? null : $endedCount,
            'invalidPulls' => $pulls === null ? null : $invalid,
            'merged' => $pulls === null ? null : $merged,
            'closedWithoutMerge' => $pulls === null ? null : $closed,
            'acceptancePercent' => $endedCount > 0 ? round(100 * $merged / $endedCount, 1) : null,
            'responseMedianHours' => self::median($responseHours),
            'responded' => count($responseHours),
            'responseLimited' => $limitedResponses,
            'unanswered' => $pulls === null ? null : $unanswered,
            'responseUnknown' => $pulls === null ? null : $unknown,
            'timeline' => $pulls === null || ($invalid > 0 && $invalid === count($pulls['nodes'])) ? null : $timeline->buckets(),
            'starterTotal' => $starterAvailable ? $starterTotal : null,
            'starterPartial' => ! $starterAvailable || $starters['partial'],
            'starterIssues' => $starterAvailable ? $starterIssues : [],
        ];
    }

    /**
     * @param  array<string, mixed>  $pull
     * @return array{seconds: int|null, complete: bool}
     */
    private static function firstResponse(array $pull, string $author, int $created, int $now): array
    {
        $earliest = null;
        $complete = true;
        foreach (['comments' => 'createdAt', 'reviews' => 'submittedAt'] as $connection => $dateField) {
            $page = self::page($pull[$connection] ?? null, 5);
            if ($page === null) {
                $complete = false;

                continue;
            }
            if ($page['partial']) {
                $complete = false;
            }
            foreach ($page['nodes'] as $event) {
                if ($connection === 'reviews' && ($event['state'] ?? null) === 'PENDING') {
                    continue;
                }
                $login = self::knownUser($event['author'] ?? null);
                if ($login === null) {
                    $type = data_get($event, 'author.__typename');
                    $rawLogin = data_get($event, 'author.login');
                    if ($type !== 'Bot' && (! is_string($rawLogin) || ! str_ends_with(strtolower($rawLogin), '[bot]'))) {
                        $complete = false;
                    }

                    continue;
                }
                if ($login === $author) {
                    continue;
                }
                $date = self::date($event[$dateField] ?? null);
                if ($date === null || $date < $created || $date > $now) {
                    $complete = false;

                    continue;
                }
                $earliest = $earliest === null ? $date : min($earliest, $date);
            }
        }

        return ['seconds' => $earliest === null ? null : $earliest - $created, 'complete' => $complete];
    }

    private static function knownUser(mixed $author): ?string
    {
        if (! is_array($author) || ($author['__typename'] ?? null) !== 'User' || ! is_string($author['login'] ?? null)) {
            return null;
        }
        $login = strtolower($author['login']);

        return $login !== '' && ! str_ends_with($login, '[bot]') ? $login : null;
    }

    /** @return array{nodes: list<array<string, mixed>>, partial: bool}|null */
    private static function page(mixed $connection, int $limit): ?array
    {
        if (! is_array($connection) || ! is_array($connection['nodes'] ?? null) || count($connection['nodes']) > $limit) {
            return null;
        }
        $partial = data_get($connection, 'pageInfo.hasNextPage');
        if (! is_bool($partial)) {
            return null;
        }
        $nodes = [];
        foreach ($connection['nodes'] as $node) {
            if (! is_array($node)) {
                return null;
            }
            $nodes[] = $node;
        }

        return ['nodes' => $nodes, 'partial' => $partial];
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

        return round(count($values) % 2 === 1 ? $values[$middle] : ($values[$middle] + $values[$middle - 1]) / 2, 1);
    }
}
