<?php

namespace App\DTOs;

use Spatie\LaravelData\Data;

readonly class GithubTokenStatusDTO extends Data
{
    public function __construct(
        public string $token,
        public ?int $remaining = null,
        public ?string $resetAt = null
    ) {}

    public function isAvaible(): bool
    {
        if ($this->resetAt === null) {
            return true;
        } 

        return now()->gte($this->resetAt);
    }
}