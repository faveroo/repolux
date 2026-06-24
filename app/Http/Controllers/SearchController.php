<?php

namespace App\Http\Controllers;

use App\DTOs\RepositoryDTO;
use App\DTOs\GithubDTO;
use App\Http\Requests\SearchRequest;
use App\Services\GithubService;
use Illuminate\Support\Arr;

class SearchController extends Controller
{
    public function search(SearchRequest $request)
    {
        return redirect()->route('user.profile', [
            'username' => $request->username
        ]);
    }

    public function profile(
        string $username,
        GithubService $githubService
    ) {
        $userInfo = $githubService->getUserInfo($username);
        $userReposInfo = $githubService->getUserReposInfo($username);
        $repos = Arr::take(Arr::sortDesc($userReposInfo, function($repo) {
            return $repo['stargazers_count'];
        }), 5);

        return inertia('profile', [
            'user' => GithubDTO::from([...$userInfo, 'repos' => RepositoryDTO::collect($repos)]),
        ]);
    }
}
