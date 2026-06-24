<?php

namespace App\DTOs;

use Spatie\LaravelData\Data;

class RepositoryDTO extends Data
{
    public function __construct(
        public int $id,
        public string $name,
        public string $full_name,
        public ?string $description,
        public ?string $language,
        public int $stargazers_count,
        public int $forks_count,
        public int $watchers_count,
        public int $open_issues_count,
        public string $html_url,
        public ?string $homepage,
        public string $default_branch,
        public array $owner,
        public int $total_count
    ) {}
}
