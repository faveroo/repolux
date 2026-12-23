<?php

namespace App\Services;

/**
 * Collection-relative, bounded counts; no identities or event history.
 */
final class ActivityTimeline
{
    private const DAY = 86400;

    private const WEEK = 7 * self::DAY;

    private const WINDOW = 90 * self::DAY;

    /** @var list<array{start: string, end: string, created: int, closed: int, merged: int}> */
    private array $buckets = [];

    public function __construct(private readonly int $now)
    {
        $start = $now - self::WINDOW;
        for ($index = 0; $index < 13; $index++) {
            $end = $start + ($index === 0 ? 6 * self::DAY : self::WEEK);
            $this->buckets[] = [
                'start' => gmdate('c', $start),
                'end' => gmdate('c', $end),
                'created' => 0,
                'closed' => 0,
                'merged' => 0,
            ];
            $start = $end;
        }
    }

    /**
     * Endpoints are inclusive only at the final observation instant; all
     * internal boundaries belong to the later bucket.
     *
     * @param  'created'|'closed'|'merged'  $kind
     */
    public function record(string $kind, int $when): void
    {
        $elapsed = $when - ($this->now - self::WINDOW);
        if ($elapsed < 0 || $when > $this->now) {
            return;
        }
        $index = $elapsed < 6 * self::DAY
            ? 0
            : min(12, 1 + intdiv($elapsed - 6 * self::DAY, self::WEEK));
        $this->buckets[$index][$kind]++;
    }

    /** @return list<array{start: string, end: string, created: int, closed: int, merged: int}> */
    public function buckets(): array
    {
        return $this->buckets;
    }
}
