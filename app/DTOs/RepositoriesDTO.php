<?php

namespace App\DTOs;

use Spatie\LaravelData\Data;

class RepositoriesDTO extends Data
{
    /**
     * Summary of __construct
     * @param string $id
     * @param string $name
     * @param string|null $description
     * @param array<int, string> $primaryLanguage
     * @param int $stargazerCount
     * @param string $url
     * @param array<string, string> $owner
     */
    public function __construct(
        public string $id,
        public string $name,
        public ?string $description,
        public ?array $primaryLanguage,
        public int $stargazerCount,
        public array $owner,
        public string $url,
    ) {}
}
