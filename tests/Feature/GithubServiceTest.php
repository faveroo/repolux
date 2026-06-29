<?php

use App\Services\GithubService;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

beforeEach(function () {
    config()->set('services.github.tokens', ['token_primary', 'token_secondary']);
});

test('can fetch user profile using combined REST and GraphQL API calls', function () {
    Http::fake([
        'https://api.github.com/users/octocat' => Http::response([
            'login' => 'octocat',
            'avatar_url' => 'https://avatars.githubusercontent.com/u/5832347?v=4',
            'name' => 'The Octocat',
            'company' => '@github',
            'location' => 'San Francisco',
            'bio' => 'git cat',
            'created_at' => '2011-01-25T18:44:36Z',
            'followers' => 10,
            'following' => 10,
            'public_repos' => '2',
        ], 200, ['X-RateLimit-Remaining' => '5000', 'X-RateLimit-Reset' => '1700000000']),

        'https://api.github.com/graphql' => Http::response([
            'data' => [
                'repositoryOwner' => [
                    'repositories' => [
                        'nodes' => [
                            [
                                'id' => 'MDEwOlJlcG9zaXRvcnkyOTAyOTc=',
                                'name' => 'hello-world',
                                'description' => 'first repo',
                                'stargazerCount' => 12,
                                'url' => 'https://github.com/octocat/hello-world',
                                'owner' => [
                                    'login' => 'octocat',
                                    'avatarUrl' => 'https://avatars.githubusercontent.com/u/5832347?v=4'
                                ],
                                'primaryLanguage' => [
                                    'name' => 'PHP'
                                ]
                            ]
                        ]
                    ]
                ]
            ]
        ], 200, ['X-RateLimit-Remaining' => '5000', 'X-RateLimit-Reset' => '1700000000']),
    ]);

    /** @var GithubService $service */
    $service = app(GithubService::class);
    $profile = $service->getProfile('octocat');

    expect($profile)->toBeArray()
        ->and($profile['login'])->toBe('octocat')
        ->and($profile['name'])->toBe('The Octocat')
        ->and($profile['repos'])->toHaveCount(1)
        ->and($profile['repos'][0]['name'])->toBe('hello-world');
});

test('can fetch repository information using REST and GraphQL API calls', function () {
    Http::fake([
        'https://api.github.com/graphql' => Http::sequence()
            ->push([
                'data' => [
                    'repository' => [
                        'id' => 'repo-123',
                        'name' => 'hello-world',
                        'nameWithOwner' => 'octocat/hello-world',
                        'description' => 'My first repo',
                        'stargazerCount' => 42,
                        'forkCount' => 5,
                        'url' => 'https://github.com/octocat/hello-world',
                        'homepageUrl' => 'https://octocat.github.io',
                        'defaultBranchRef' => [
                            'name' => 'main',
                            'target' => [
                                'history' => [
                                    'totalCount' => 150
                                ]
                            ]
                        ],
                        'watchers' => [
                            'totalCount' => 10
                        ],
                        'issues' => [
                            'totalCount' => 3
                        ],
                        'owner' => [
                            'login' => 'octocat',
                            'avatarUrl' => 'https://avatars.githubusercontent.com/u/5832347?v=4',
                            'url' => 'https://github.com/octocat',
                            'name' => 'The Octocat'
                        ]
                    ]
                ]
            ], 200, ['X-RateLimit-Remaining' => '5000', 'X-RateLimit-Reset' => '1700000000'])
            ->push([
                'data' => [
                    'repository' => [
                        'refs' => [
                            'nodes' => [
                                [
                                    'name' => 'main',
                                    'target' => [
                                        'committedDate' => '2026-06-29T12:00:00Z'
                                    ]
                                ]
                            ]
                        ]
                    ]
                ]
            ], 200, ['X-RateLimit-Remaining' => '5000', 'X-RateLimit-Reset' => '1700000000']),

        'https://api.github.com/repos/octocat/hello-world/languages' => Http::response([
            'PHP' => 60000,
            'TypeScript' => 40000
        ], 200, ['X-RateLimit-Remaining' => '5000', 'X-RateLimit-Reset' => '1700000000']),
    ]);

    /** @var GithubService $service */
    $service = app(GithubService::class);
    $repo = $service->getRepository('octocat', 'hello-world');

    expect($repo)->toBeArray()
        ->and($repo['name'])->toBe('hello-world')
        ->and($repo['languages'])->toBe(['PHP' => 60.0, 'TypeScript' => 40.0])
        ->and($repo['latest_branch'])->toBe('main');
});

test('rotates tokens when rate limit is exceeded', function () {
    Http::fake([
        'https://api.github.com/users/octocat' => Http::sequence()
            ->push([], 403, ['X-RateLimit-Remaining' => '0', 'X-RateLimit-Reset' => (string) (time() + 3600)])
            ->push([
                'login' => 'octocat',
                'avatar_url' => 'https://avatars.githubusercontent.com/u/5832347?v=4',
                'name' => 'The Octocat',
                'company' => '@github',
                'location' => 'San Francisco',
                'bio' => 'git cat',
                'created_at' => '2011-01-25T18:44:36Z',
                'followers' => 10,
                'following' => 10,
                'public_repos' => '2',
            ], 200, ['X-RateLimit-Remaining' => '5000', 'X-RateLimit-Reset' => '1700000000']),

        'https://api.github.com/graphql' => Http::response([
            'data' => [
                'repositoryOwner' => [
                    'repositories' => [
                        'nodes' => []
                    ]
                ]
            ]
        ], 200, ['X-RateLimit-Remaining' => '5000', 'X-RateLimit-Reset' => '1700000000']),
    ]);

    /** @var GithubService $service */
    $service = app(GithubService::class);
    $profile = $service->getProfile('octocat');

    expect($profile)->toBeArray()
        ->and($profile['login'])->toBe('octocat');
});

test('throws ValidationException when REST call returns 404', function () {
    Http::fake([
        'https://api.github.com/repos/octocat/hello-world/languages' => Http::response([], 404),
        'https://api.github.com/graphql' => Http::response([
            'data' => [
                'repository' => [
                    'id' => 'repo-123',
                    'name' => 'hello-world',
                    'nameWithOwner' => 'octocat/hello-world',
                    'description' => 'My first repo',
                    'stargazerCount' => 42,
                    'forkCount' => 5,
                    'url' => 'https://github.com/octocat/hello-world',
                    'homepageUrl' => 'https://octocat.github.io',
                    'defaultBranchRef' => [
                        'name' => 'main',
                        'target' => [
                            'history' => [
                                'totalCount' => 150
                            ]
                        ]
                    ],
                    'watchers' => [
                        'totalCount' => 10
                    ],
                    'issues' => [
                        'totalCount' => 3
                    ],
                    'owner' => [
                        'login' => 'octocat',
                        'avatarUrl' => 'https://avatars.githubusercontent.com/u/5832347?v=4',
                        'url' => 'https://github.com/octocat',
                        'name' => 'The Octocat'
                    ]
                ]
            ]
        ]),
    ]);

    /** @var GithubService $service */
    $service = app(GithubService::class);

    $this->expectException(ValidationException::class);
    $this->expectExceptionMessage('Erro ao procurar linguagens');

    $service->getRepository('octocat', 'hello-world');
});
