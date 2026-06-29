<?php

namespace App\Services\Managers;

use Illuminate\Support\Facades\Cache;
use RuntimeException;

class GithubTokenManager
{
    public function getToken(): string
    {
        $tokens = config('services.github.tokens');

        $avaible = collect($tokens)
            ->sortByDesc(fn ($token) => $this->remaining($token));
        
        foreach($avaible as $token) {
            if (! $this->isBlocked($token)) {
                return $token;
            }
        }

        throw new RuntimeException(
            'Nenhum token GitHub disponível'
        );
    }

    public function markExhausted(
        string $token,
        string $resetAt,
    ): void {
        Cache::put(
        $this->key($token),
        [
            'blocked_until' => $resetAt,
        ],
        now()->diffInSeconds($resetAt));
    }

    public function remaining(string $token): int
    {
        return Cache::get(
            $this->remainingKey($token),
            999999
        );
    }

    public function updateRemaining(string $token, int $remaining): void
    {
        Cache::put(
            $this->remainingKey($token),
            $remaining,
            now()->addMinutes(60)
        );
    }

    private function key(string $token): string
    {
        return 'github:blocked' . md5($token);
    }

    private function remainingKey(string $token): string
    {
        return 'github:remaining:' . md5($token);
    }

    public function isBlocked(string $token): bool
    {
        $data = Cache::get($this->key($token));
        
        if (! $data) {
            return false;
        }

        return now()->lt($data['blocked_until']);
    }
}