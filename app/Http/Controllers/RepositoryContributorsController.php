<?php

namespace App\Http\Controllers;

use App\Services\GithubService;
use Inertia\Response;

class RepositoryContributorsController extends Controller
{
    public function __invoke(string $username, string $repo, GithubService $github): Response
    {
        return inertia('contributors', ['ranking' => $github->getRepositoryContributors($username, $repo)]);
    }
}
