<?php

namespace App\DTOs;

use Spatie\LaravelData\Data;
use Spatie\LaravelData\DataCollection;

class GithubDTO extends Data
{
    public function __construct(
        public string $login,
        public string $avatar_url,
        public ?string $name,
        public ?string $company,
        public ?string $location,
        public ?string $bio,
        public string $created_at,
        public int $followers,
        public int $following,
        public string $public_repos,
        /** @var DataCollection<int, RepositoriesDTO> */
        public DataCollection $repos,
    ) {}
}
