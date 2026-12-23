<?php

use App\Services\GithubService;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\RateLimiter;
use Inertia\Testing\AssertableInertia;
use Symfony\Component\HttpKernel\Exception\HttpException;

beforeEach(function () {
    config()->set('services.github.token', 'synthetic-test-token');
    Http::preventStrayRequests();
});

function publicRepoFixture(array $overrides = []): array
{
    return array_replace([
        'id' => 'repo-test',
        'name' => 'hello-world',
        'nameWithOwner' => 'octocat/hello-world',
        'description' => 'Synthetic public repository',
        'owner' => ['login' => 'octocat'],
        'isPrivate' => false,
        'visibility' => 'PUBLIC',
        'stargazerCount' => 12,
        'forkCount' => 3,
        'isFork' => false,
        'isArchived' => false,
        'languages' => ['totalSize' => 100, 'edges' => [['size' => 60, 'node' => ['name' => 'PHP']]]],
        'defaultBranchRef' => ['name' => 'main'],
        'object' => ['text' => 'Synthetic README'],
    ], $overrides);
}

test('profile uses a public owner query and never returns private repositories or memberships', function () {
    Http::fake(['https://api.github.com/graphql' => Http::response(['data' => ['repositoryOwner' => [
        '__typename' => 'User', 'login' => 'octocat', 'avatarUrl' => 'https://avatars.githubusercontent.com/u/1',
        'organizations' => ['nodes' => [['login' => 'hidden-org']]],
        'repositories' => ['totalCount' => 1, 'nodes' => [
            publicRepoFixture(), publicRepoFixture(['name' => 'secret', 'isPrivate' => true, 'visibility' => 'PRIVATE']),
            publicRepoFixture(['name' => 'collaborator-repo', 'owner' => ['login' => 'other']]),
        ]],
    ]]], 200)]);
    $service = app(GithubService::class);
    $profile = $service->getProfile('Octocat');
    expect($profile['repos'])->toHaveCount(1)
        ->and($profile['repos'][0]['name'])->toBe('hello-world')
        ->and($profile['organizations'])->toBeNull();
    expect($service->getProfile('octocat'))->toBe($profile);
    Http::assertSentCount(1);
    Http::assertSent(fn ($request) => $request['variables'] === ['login' => 'octocat']
        && str_contains($request['query'], 'privacy: PUBLIC')
        && ! str_contains($request['query'], 'organizations'));
});

test('private repository rejected before content query', function () {
    Http::fake(['https://api.github.com/graphql' => Http::response(['data' => ['repository' => publicRepoFixture(['isPrivate' => true, 'visibility' => 'PRIVATE'])]])]);
    try {
        app(GithubService::class)->getRepository('octocat', 'hello-world');
        $this->fail('Private repository should not be displayed.');
    } catch (HttpException $e) {
        expect($e->getStatusCode())->toBe(404);
    }
    Http::assertSentCount(1);
    Http::assertSent(fn ($request) => ! str_contains($request['query'], 'README.md'));
});

test('public repository checks visibility twice, retains observed time and uses full language denominator', function () {
    Http::fake(['https://api.github.com/graphql' => Http::sequence()
        ->push(['data' => ['repository' => publicRepoFixture()]])
        ->push(['data' => ['repository' => publicRepoFixture()]])]);
    $service = app(GithubService::class);
    $repo = $service->getRepository('Octocat', 'Hello-World');
    expect($repo['languages'])->toBe(['PHP' => 60.0])
        ->and($repo['defaultBranchRef']['name'])->toBe('main')
        ->and($repo['object']['text'])->toBe('Synthetic README')
        ->and($repo['observedAt'])->toBeString();
    expect($service->getRepository('octocat', 'hello-world'))->toBe($repo);
    Http::assertSentCount(2);
});

test('repository changing visibility aborts without caching content', function () {
    Http::fake(['https://api.github.com/graphql' => Http::sequence()
        ->push(['data' => ['repository' => publicRepoFixture()]])
        ->push(['data' => ['repository' => publicRepoFixture(['visibility' => 'PRIVATE', 'isPrivate' => true])]])]);
    try {
        app(GithubService::class)->getRepository('octocat', 'hello-world');
        $this->fail('Private repository should not be displayed.');
    } catch (HttpException $e) {
        expect($e->getStatusCode())->toBe(404);
    }
    Http::assertSentCount(2);
});

test('GraphQL 200 rate-limit error blocks subsequent upstream requests until reset', function () {
    Http::fake(['https://api.github.com/graphql' => Http::response([
        'errors' => [['type' => 'RATE_LIMITED', 'message' => 'rate limit exceeded']],
    ], 200, ['X-RateLimit-Remaining' => '0', 'X-RateLimit-Reset' => (string) (time() + 600)])]);
    foreach (['octocat', 'someone'] as $login) {
        try {
            app(GithubService::class)->getProfile($login);
            $this->fail('Rate limiting should stop requests.');
        } catch (HttpException $e) {
            expect($e->getStatusCode())->toBe(429)->and((int) $e->getHeaders()['Retry-After'])->toBeGreaterThan(0);
        }
    }
    Http::assertSentCount(1);
});

test('secondary rate limit honours Retry-After and does not rotate credentials', function () {
    Http::fake(['https://api.github.com/graphql' => Http::response(['message' => 'Secondary rate limit'], 403, ['Retry-After' => '120'])]);
    try {
        app(GithubService::class)->getProfile('octocat');
        $this->fail('Rate limiting should stop requests.');
    } catch (HttpException $e) {
        expect($e->getStatusCode())->toBe(429)->and($e->getHeaders()['Retry-After'])->toBe('120');
    }
    Http::assertSentCount(1);
    Http::assertSent(fn ($request) => $request->hasHeader('Authorization', 'Bearer synthetic-test-token'));
});

test('invalid route input makes no upstream request', function () {
    foreach (['https://evil.example/foo', '..', 'with space'] as $login) {
        try {
            app(GithubService::class)->getProfile($login);
            $this->fail('Invalid login should not be displayed.');
        } catch (HttpException $e) {
            expect($e->getStatusCode())->toBe(404);
        }
    }
    Http::assertNothingSent();
});

test('search accepts handles and exact github profile URLs, rejects unrelated URLs', function () {
    $this->post('/search', ['username' => '@octocat'])->assertRedirect('/users/octocat');
    $this->post('/search', ['username' => 'https://github.com/octocat/'])->assertRedirect('/users/octocat');
    $this->post('/search', ['username' => 'https://evil.example/octocat'])->assertSessionHasErrors('username');
    $this->post('/search', ['username' => 'https://github.com/octocat/repo'])->assertRedirect('/users/octocat/repo');
    $this->post('/search', ['username' => 'octocat/repo'])->assertRedirect('/users/octocat/repo');
    $this->post('/search', ['username' => 'octocat', 'repo' => 'injected'])->assertRedirect('/users/octocat');
    $this->post('/search', ['username' => 'https://github.com/octocat/repo/issues'])->assertSessionHasErrors('username');
    $this->post('/search', ['username' => 'https://github.com/octocat/repo?token=x'])->assertSessionHasErrors('username');
    $this->post('/search', ['username' => 'octocat/..'])->assertSessionHasErrors('username');
    Http::assertNothingSent();
});

test('comparison evidence does not query or cache README content', function () {
    Http::fake(['https://api.github.com/graphql' => Http::sequence()
        ->push(['data' => ['repository' => publicRepoFixture()]])
        ->push(['data' => ['repository' => publicRepoFixture()]])]);
    $repo = app(GithubService::class)->getRepository('octocat', 'hello-world', false);
    expect($repo['object'])->toBeNull();
    Http::assertSentCount(2);
    Http::assertNotSent(fn ($request) => str_contains($request['query'], 'README.md'));
    Http::assertNotSent(fn ($request) => str_contains($request['query'], 'TAG_COMMIT_DATE'));
});

test('public lookup returns a branded not-found page indistinguishable from private', function () {
    Http::fake(['https://api.github.com/graphql' => Http::response(['data' => ['repository' => publicRepoFixture(['visibility' => 'PRIVATE', 'isPrivate' => true])]])]);
    $this->withoutVite()->get('/users/octocat/hello-world')->assertNotFound()->assertInertia(fn (AssertableInertia $page) => $page->component('error')->where('status', 404)->missing('repo')->etc());
});

test('public rate-limit page keeps the upstream retry header', function () {
    Http::fake(['https://api.github.com/graphql' => Http::response(['message' => 'Secondary rate limit'], 403, ['Retry-After' => '120'])]);
    $this->withoutVite()->get('/users/octocat')->assertStatus(429)->assertHeader('Retry-After', '120')->assertInertia(fn (AssertableInertia $page) => $page->component('error')->where('status', 429)->where('retryAfter', '120')->etc());
});

test('health query is opt-in, bounded, guarded and cached separately', function () {
    Http::fake(['https://api.github.com/graphql' => Http::sequence()
        ->push(['data' => ['repository' => publicRepoFixture()]])
        ->push(['data' => ['repository' => publicRepoFixture()]])
        ->push(['data' => ['repository' => publicRepoFixture()]])
        ->push(['data' => ['repository' => publicRepoFixture([
            'healthIssues' => ['totalCount' => 0, 'nodes' => [], 'pageInfo' => ['hasNextPage' => false]],
        ])]])]);
    $service = app(GithubService::class);
    expect($service->getRepository('octocat', 'hello-world')['health'])->toBeNull();
    Http::assertNotSent(fn ($request) => str_contains($request['query'], 'healthIssues'));
    $health = $service->getRepository('octocat', 'hello-world', true, true)['health'];
    expect($health['net'])->toBe(0)->and($health['resolutionMedianDays'])->toBeNull();
    $service->getRepository('octocat', 'hello-world', true, true);
    Http::assertSentCount(4);
    Http::assertSent(fn ($request) => str_contains($request['query'], 'healthIssues: issues(first: 30')
        && str_contains($request['query'], 'comments(first: 5)')
        && str_contains($request['query'], 'history(first: 50)'));
});

test('contribution radar is independently opt-in and guards aggregate cache', function () {
    Http::fake(['https://api.github.com/graphql' => Http::sequence()
        ->push(['data' => ['repository' => publicRepoFixture()]])
        ->push(['data' => ['repository' => publicRepoFixture()]])
        ->push(['data' => ['repository' => publicRepoFixture()]])
        ->push(['data' => ['repository' => publicRepoFixture([
            'radarPulls' => ['totalCount' => 0, 'nodes' => [], 'pageInfo' => ['hasNextPage' => false]],
        ])]])]);
    $service = app(GithubService::class);
    expect($service->getRepository('octocat', 'hello-world', false, true)['radar'])->toBeNull();
    Http::assertNotSent(fn ($request) => str_contains($request['query'], 'radarPulls'));
    $radar = $service->getRepository('octocat', 'hello-world', false, false, true)['radar'];
    expect($radar['pullsObserved'])->toBe(0)->and($radar['starterTotal'])->toBeNull();
    $service->getRepository('octocat', 'hello-world', false, false, true);
    Http::assertSentCount(4);
    Http::assertSent(fn ($request) => str_contains($request['query'], 'radarPulls: pullRequests(first: 30')
        && str_contains($request['query'], 'reviews(first: 5)')
        && ! str_contains($request['query'], 'healthIssues')
        && ! str_contains($request['query'], 'README.md'));
});

test('local minute quota exposes only the exhausted window retry time', function () {
    Http::fake();
    RateLimiter::hit('github:public:v3:hour', 3600);
    for ($i = 0; $i < 30; $i++) {
        RateLimiter::hit('github:public:v3:minute', 60);
    }

    $response = $this->withoutVite()->get('/users/octocat')->assertStatus(429);
    $delay = (int) $response->headers->get('Retry-After');
    expect($delay)->toBeGreaterThan(0)->toBeLessThanOrEqual(60);
    Http::assertNothingSent();
});

test('local hourly quota prevails when both budgets are exhausted', function () {
    Http::fake();
    for ($i = 0; $i < 1200; $i++) {
        RateLimiter::hit('github:public:v3:hour', 3600);
        if ($i < 30) {
            RateLimiter::hit('github:public:v3:minute', 60);
        }
    }

    $response = $this->withoutVite()->get('/users/octocat')->assertStatus(429);
    $delay = (int) $response->headers->get('Retry-After');
    expect($delay)->toBeGreaterThan(60)->toBeLessThanOrEqual(3600);
    Http::assertNothingSent();
});

test('last successful upstream response remains cached during primary quota cooldown', function () {
    Http::fake(['https://api.github.com/graphql' => Http::response([
        'data' => ['repositoryOwner' => ['login' => 'octocat']],
    ], 200, ['X-RateLimit-Remaining' => '0', 'X-RateLimit-Reset' => (string) (time() + 600)])]);

    $this->withoutVite()->get('/users/octocat')->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->component('profile')->where('user.login', 'octocat')->etc());
    $this->get('/users/octocat')->assertOk();
    $response = $this->get('/users/another')->assertStatus(429);
    expect((int) $response->headers->get('Retry-After'))->toBeGreaterThan(0);
    Http::assertSentCount(1);
});
