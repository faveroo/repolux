<?php

namespace App\Http\Controllers;

use App\Http\Requests\SearchRequest;
use App\Services\GithubService;
use Illuminate\Http\RedirectResponse;
use Inertia\Response;

class SearchController extends Controller
{
    public function search(SearchRequest $request): RedirectResponse
    {
        $data = $request->validated();
        if ($data['repo'] !== null) {
            return redirect()->route('user.repository', [
                'username' => $data['username'],
                'repo' => $data['repo'],
            ]);
        }

        return redirect()->route('user.profile', ['username' => $data['username']]);
    }

    public function profile(
        string $username,
        GithubService $githubService
    ): Response {
        return inertia('profile', [
            'user' => $githubService->getProfile($username),
        ]);
    }

    public function repository(
        string $username,
        string $repo,
        GithubService $githubService
    ): Response {
        $searchedUser = request('searchedUser');
        if (! is_string($searchedUser) || ! preg_match('/\A[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*\z/D', $searchedUser) || strlen($searchedUser) > 39) {
            $searchedUser = $username;
        }

        return inertia('repository', [
            'repo' => $githubService->getRepository($username, $repo, true, request()->query('health') === '1', request()->query('radar') === '1'),
            'searchedUser' => $searchedUser,
        ]);
    }
}
