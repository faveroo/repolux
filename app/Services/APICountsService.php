<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;

class APICountsService
{
    public function count(string $key): void
    {
        Cache::add($key, 0, now()->endOfHour());
        Cache::increment($key);

        $count = Cache::get(
            'github_api_calls:' . now()->format('Y-m-d-H'),
            0
        );

        logger($count);
    }
}