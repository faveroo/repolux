<?php

namespace App\DTOs;

use Spatie\LaravelData\Data;

class RepositoriesDTO extends Data
{
    public function __construct(
        public string $id,
        public string $name,
        public ?string $description,
        public ?array $primaryLanguage,
        public int $stargazerCount,
        public string $url,
    ) {}
}
