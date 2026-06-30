<?php

namespace App\DTOs;

use Spatie\LaravelData\Data;

class RepositoryDTO extends Data
{
    /**
     * Summary of __construct
     *
     * @param  string|null  $description
     * @param  array<string, int>  $languages
     * @param  string|null  $homepageUrl
     * @param array<string, int> $watchers
     * @param array<string, int> $issues
     * @param array<string, mixed> $defaultBranchRef
     * @param  array<string, mixed>  $owner
     * @param string|null $latest_branch
     * @param array<string, array<string, string>> $name
     */
    public function __construct(
        public string $id,
        public string $name,
        public string $nameWithOwner,
        public ?string $description,
        public int $stargazerCount,
        public int $forkCount,
        public array $watchers,
        public array $issues,
        public string $url,
        public ?string $homepageUrl,
        public array $defaultBranchRef,
        public array $owner,
        public array $languages,
        public ?string $latest_branch,
        public ?array $object
    ) {}
}
