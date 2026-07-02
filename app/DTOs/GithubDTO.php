<?php

namespace App\DTOs;

use Spatie\LaravelData\Data;
use Spatie\LaravelData\DataCollection;

class GithubDTO extends Data
{
    /**
     * Summary of __construct
     * @param string $login
     * @param string $avatarUrl
     * @param string|null $name
     * @param string|null $company
     * @param string|null $location
     * @param string|null $bio
     * @param string $createdAt
     * @param array<string, int> $followers
     * @param array<string, int> $following
     * @param array<string, int> $repositories
     * @param DataCollection $repos
     * @param array<string, mixed> $organizations
     */
    public function __construct(
        public string $login,
        public string $avatarUrl,
        public ?string $name,
        public ?string $company,
        public ?string $location,
        public ?string $bio,
        public string $createdAt,
        public ?array $followers,
        public ?array $following,
        public array $repositories,
        /** @var DataCollection<int, RepositoriesDTO> */
        public DataCollection $repos,
        public ?array $organizations
    ) {}
}
