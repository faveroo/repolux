<?php

namespace App\Services;

use DateTimeImmutable;

final class RepositoryContributors
{
    public const LIMIT = 100;

    /**
     * Build a repository-local ranking of observed primary authors, not a ranking of developers.
     *
     * @param  array<string, mixed>  $repo
     * @return array<string, mixed>
     */
    public static function calculate(array $repo): array
    {
        $branch = data_get($repo, 'defaultBranchRef.name');
        $history = data_get($repo, 'defaultBranchRef.target.history');
        $available = is_array($history) && is_array($history['nodes'] ?? null) && array_is_list($history['nodes']);
        $nodes = $available ? array_slice($history['nodes'], 0, self::LIMIT) : [];
        $total = is_array($history) ? ($history['totalCount'] ?? null) : null;
        $total = is_int($total) && $total >= 0 ? $total : null;
        $hasNext = data_get($history, 'pageInfo.hasNextPage');
        $seen = [];
        $accounts = [];
        $invalid = $duplicates = $unlinked = $dated = 0;
        $oldest = $newest = null;

        foreach ($nodes as $node) {
            $oid = data_get($node, 'oid');
            if (! is_string($oid) || ! preg_match('/\A[0-9a-f]{40}\z/Di', $oid)) {
                $invalid++;

                continue;
            }
            $oid = strtolower($oid);
            if (isset($seen[$oid])) {
                $duplicates++;

                continue;
            }
            $seen[$oid] = true;
            $date = self::date(data_get($node, 'committedDate'));
            if ($date !== null) {
                $dated++;
                $oldest = $oldest === null || $date < $oldest ? $date : $oldest;
                $newest = $newest === null || $date > $newest ? $date : $newest;
            }

            $login = data_get($node, 'author.user.login');
            if (! is_string($login) || ! preg_match('/\A[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*(?:\[bot\])?\z/D', $login) || strlen($login) > 44) {
                $unlinked++;

                continue;
            }
            // The public account login is normalized for counting; the raw actor/name/email never leaves this method.
            $key = strtolower($login);
            $accounts[$key] ??= ['login' => $key, 'commits' => 0];
            $accounts[$key]['commits']++;
        }

        $ranked = array_values($accounts);
        usort($ranked, fn (array $a, array $b): int => ($b['commits'] <=> $a['commits']) ?: strcmp($a['login'], $b['login']));
        $rank = 0;
        $previous = null;
        foreach ($ranked as $index => &$row) {
            if ($row['commits'] !== $previous) {
                $rank = $index + 1;
                $previous = $row['commits'];
            }
            $row['rank'] = $rank;
        }
        unset($row);

        $observed = $available ? count($seen) : null;
        $partial = ! $available || $hasNext !== false || $total === null || $total !== $observed
            || $invalid > 0 || $duplicates > 0 || count($history['nodes'] ?? []) > self::LIMIT;

        return [
            'branch' => is_string($branch) && strlen($branch) <= 255 ? $branch : null,
            'limit' => self::LIMIT,
            'total' => $available && $total !== null && $observed !== null && $total >= $observed ? $total : null,
            'observed' => $observed,
            'nodesRead' => $available ? count($nodes) : null,
            'linked' => $available ? count($seen) - $unlinked : null,
            'unlinked' => $available ? $unlinked : null,
            'invalid' => $available ? $invalid : null,
            'duplicates' => $available ? $duplicates : null,
            'dated' => $available ? $dated : null,
            'oldest' => $oldest,
            'newest' => $newest,
            'partial' => $partial,
            'contributors' => $ranked,
        ];
    }

    private static function date(mixed $value): ?string
    {
        if (! is_string($value) || ! preg_match('/\A\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\z/D', $value)) {
            return null;
        }

        $date = DateTimeImmutable::createFromFormat('!Y-m-d\TH:i:s\Z', $value, new \DateTimeZone('UTC'));

        return $date !== false && $date->format('Y-m-d\TH:i:s\Z') === $value ? $value : null;
    }
}
