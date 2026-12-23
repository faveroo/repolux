<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\RateLimiter;
use Symfony\Component\HttpKernel\Exception\HttpException;

class GithubService
{
    private const PREFIX = 'github:public:v3:';

    /** @return array<string, mixed> */
    public function getProfile(string $username): array
    {
        $login = $this->login($username);

        return $this->cached('profile:'.$login, function () use ($login) {
            $data = $this->query(<<<'GRAPHQL'
                query($login: String!) {
                    repositoryOwner(login: $login) {
                        __typename login avatarUrl
                        ... on User {
                            name company location bio createdAt
                            followers { totalCount }
                            following { totalCount }
                        }
                        ... on Organization { name description location createdAt }
                        repositories(privacy: PUBLIC, ownerAffiliations: [OWNER], first: 10,
                            orderBy: {field: STARGAZERS, direction: DESC}) {
                            totalCount
                            nodes {
                                id name description stargazerCount forkCount url isPrivate visibility isFork isArchived updatedAt pushedAt
                                licenseInfo { spdxId name }
                                owner { login avatarUrl }
                                primaryLanguage { name }
                            }
                        }
                    }
                }
                GRAPHQL, ['login' => $login]);
            $owner = $data['repositoryOwner'] ?? null;
            if (! is_array($owner) || strcasecmp((string) ($owner['login'] ?? ''), $login) !== 0) {
                abort(404, 'GitHub profile not found.');
            }
            $repos = [];
            foreach (array_slice($owner['repositories']['nodes'] ?? [], 0, 10) as $repo) {
                if ($this->publicRepository($repo) && strcasecmp($repo['owner']['login'] ?? '', $login) === 0) {
                    $repos[] = $this->fields($repo, ['id', 'name', 'description', 'stargazerCount', 'forkCount', 'url', 'owner', 'primaryLanguage', 'isFork', 'isArchived', 'updatedAt', 'pushedAt', 'licenseInfo']);
                }
            }

            return [
                ...$this->fields($owner, ['__typename', 'login', 'avatarUrl', 'name', 'company', 'location', 'createdAt', 'followers', 'following']),
                'bio' => $owner['bio'] ?? $owner['description'] ?? null,
                'repositories' => ['totalCount' => $owner['repositories']['totalCount'] ?? null],
                'repos' => $repos,
                'organizations' => null,
                'observedAt' => now()->utc()->toIso8601String(),
            ];
        });
    }

    /** @return array<string, mixed> */
    public function getRepository(string $username, string $repository, bool $includeReadme = true, bool $includeHealth = false, bool $includeRadar = false): array
    {
        $owner = $this->login($username);
        if (! preg_match('/\A[A-Za-z0-9_.-]{1,100}\z/D', $repository) || in_array($repository, ['.', '..'], true)) {
            abort(404, 'GitHub repository not found.');
        }
        $name = strtolower($repository);

        return $this->cached(($includeRadar ? 'radar-v4:' : '').($includeHealth ? 'health-v3:' : '').($includeReadme ? 'repo:' : 'evidence:').$owner.':'.$name, function () use ($owner, $name, $includeReadme, $includeHealth, $includeRadar) {
            // Visibility is checked before requesting content and independently checked again below.
            $vars = ['owner' => $owner, 'name' => $name];
            $guard = $this->query(<<<'GRAPHQL'
                query($owner: String!, $name: String!) {
                    repository(owner: $owner, name: $name) { name isPrivate visibility owner { login } }
                }
                GRAPHQL, $vars);
            $this->assertPublic($guard['repository'] ?? null, $owner, $name);
            $query = <<<'GRAPHQL'
                query($owner: String!, $name: String!) {
                    repository(owner: $owner, name: $name) {
                        id name nameWithOwner description stargazerCount forkCount url homepageUrl isPrivate visibility
                        isFork isArchived updatedAt pushedAt licenseInfo { spdxId name }
                        latestRelease { tagName publishedAt }
                        defaultBranchRef { name target { ... on Commit { history { totalCount } } } }
                        object(expression: "HEAD:README.md") { ... on Blob { text byteSize } }
                        issues(states: OPEN) { totalCount }
                        watchers { totalCount }
                        # HEALTH_START
                        healthIssues: issues(first: 30, orderBy: {field: UPDATED_AT, direction: DESC}) {
                            totalCount pageInfo { hasNextPage }
                            nodes {
                                createdAt updatedAt closedAt state stateReason
                                author { login __typename }
                                comments(first: 5) {
                                    pageInfo { hasNextPage }
                                    nodes { author { login __typename } }
                                }
                            }
                        }
                        healthBranch: defaultBranchRef {
                            target { ... on Commit {
                                history(first: 50) {
                                    pageInfo { hasNextPage }
                                    nodes { committedDate author { user { login } } }
                                }
                            } }
                        }
                        healthReleases: releases(first: 10, orderBy: {field: CREATED_AT, direction: DESC}) {
                            pageInfo { hasNextPage }
                            nodes { publishedAt isDraft isPrerelease }
                        }
                        # HEALTH_END
                        # RADAR_START
                        hasIssuesEnabled
                        radarPulls: pullRequests(first: 30, orderBy: {field: UPDATED_AT, direction: DESC}) {
                            totalCount pageInfo { hasNextPage }
                            nodes {
                                createdAt closedAt mergedAt state
                                author { login __typename }
                                comments(first: 5) {
                                    pageInfo { hasNextPage }
                                    nodes { createdAt author { login __typename } }
                                }
                                reviews(first: 5) {
                                    pageInfo { hasNextPage }
                                    nodes { submittedAt state author { login __typename } }
                                }
                            }
                        }
                        radarStarterIssues: issues(first: 10, states: OPEN, labels: ["good first issue"],
                            orderBy: {field: CREATED_AT, direction: DESC}) {
                            totalCount pageInfo { hasNextPage }
                            nodes { number title state updatedAt assignees { totalCount } comments { totalCount } }
                        }
                        radarHelpIssues: issues(first: 10, states: OPEN, labels: ["help wanted"],
                            orderBy: {field: CREATED_AT, direction: DESC}) {
                            totalCount pageInfo { hasNextPage }
                            nodes { number title state updatedAt assignees { totalCount } comments { totalCount } }
                        }
                        # RADAR_END
                        owner { login avatarUrl url ... on User { name } ... on Organization { name } }
                        languages(first: 8, orderBy: {field: SIZE, direction: DESC}) {
                            totalSize edges { size node { name } }
                        }
                    }
                }
                GRAPHQL;
            if (! $includeHealth) {
                $start = strpos($query, '# HEALTH_START');
                $end = strpos($query, '# HEALTH_END');
                if ($start !== false && $end !== false) {
                    $query = substr_replace($query, '', $start, $end - $start + strlen('# HEALTH_END'));
                }
            }
            if (! $includeRadar) {
                $start = strpos($query, '# RADAR_START');
                $end = strpos($query, '# RADAR_END');
                if ($start !== false && $end !== false) {
                    $query = substr_replace($query, '', $start, $end - $start + strlen('# RADAR_END'));
                }
            }
            if (! $includeReadme) {
                // Comparison never reads README content or the ordinary all-time commit count.
                $query = str_replace(['object(expression: "HEAD:README.md") { ... on Blob { text byteSize } }', 'target { ... on Commit { history { totalCount } } }'], '', $query);
            }
            $data = $this->query($query, $vars);
            $repo = $data['repository'] ?? null;
            $this->assertPublic($repo, $owner, $name);
            $languages = [];
            $total = $repo['languages']['totalSize'] ?? 0;
            if (is_int($total) && $total > 0) {
                foreach (array_slice($repo['languages']['edges'] ?? [], 0, 8) as $edge) {
                    if (is_int($edge['size'] ?? null) && is_string($edge['node']['name'] ?? null)) {
                        $languages[$edge['node']['name']] = round(100 * $edge['size'] / $total, 2);
                    }
                }
            }
            $readme = $includeReadme ? ($repo['object']['text'] ?? null) : null;

            return [
                ...$this->fields($repo, ['id', 'name', 'nameWithOwner', 'description', 'stargazerCount', 'forkCount', 'url', 'homepageUrl', 'issues', 'watchers', 'owner', 'defaultBranchRef', 'isFork', 'isArchived', 'updatedAt', 'pushedAt', 'licenseInfo', 'latestRelease']),
                'languages' => $languages,
                'health' => $includeHealth ? RepositoryHealth::calculate($repo, time()) : null,
                'radar' => $includeRadar ? ContributionRadar::calculate($repo, time()) : null,
                'observedAt' => now()->utc()->toIso8601String(),
                'object' => is_string($readme) ? ['text' => mb_strcut($readme, 0, 65536, 'UTF-8')] : null,
            ];
        });
    }

    /** @return array<string, mixed> */
    public function getRepositoryContributors(string $username, string $repository): array
    {
        $owner = $this->login($username);
        if (! preg_match('/\A[A-Za-z0-9_.-]{1,100}\z/D', $repository) || in_array($repository, ['.', '..'], true)) {
            abort(404, 'GitHub repository not found.');
        }
        $name = strtolower($repository);

        // Separate, opt-in cache: ordinary repository/compare views never request author identities.
        return $this->cached('contributors-v1:'.$owner.':'.$name, function () use ($owner, $name) {
            $vars = ['owner' => $owner, 'name' => $name];
            $guard = $this->query(<<<'GRAPHQL'
                query($owner: String!, $name: String!) {
                    repository(owner: $owner, name: $name) { name isPrivate visibility owner { login } }
                }
                GRAPHQL, $vars);
            $this->assertPublic($guard['repository'] ?? null, $owner, $name);
            $data = $this->query(<<<'GRAPHQL'
                query($owner: String!, $name: String!) {
                    repository(owner: $owner, name: $name) {
                        name isPrivate visibility owner { login }
                        defaultBranchRef {
                            name
                            target { ... on Commit {
                                history(first: 100) {
                                    totalCount
                                    pageInfo { hasNextPage }
                                    nodes { oid committedDate author { user { login } } }
                                }
                            } }
                        }
                    }
                }
                GRAPHQL, $vars);
            $repo = $data['repository'] ?? null;
            $this->assertPublic($repo, $owner, $name);

            return [
                'owner' => $owner,
                'name' => $name,
                'observedAt' => now()->utc()->toIso8601String(),
                ...RepositoryContributors::calculate($repo),
            ];
        });
    }

    private function login(string $username): string
    {
        if (! preg_match('/\A[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*\z/D', $username) || strlen($username) > 39) {
            abort(404, 'GitHub profile not found.');
        }

        return strtolower($username);
    }

    /**
     * @param  array<string, mixed>  $value
     * @param  list<string>  $fields
     * @return array<string, mixed>
     */
    private function fields(array $value, array $fields): array
    {
        return array_replace(array_fill_keys($fields, null), array_intersect_key($value, array_flip($fields)));
    }

    private function publicRepository(mixed $repo): bool
    {
        return is_array($repo) && ($repo['visibility'] ?? null) === 'PUBLIC' && ($repo['isPrivate'] ?? null) === false;
    }

    private function assertPublic(mixed $repo, string $owner, string $name): void
    {
        if (! $this->publicRepository($repo)
            || strcasecmp($repo['owner']['login'] ?? '', $owner) !== 0
            || strcasecmp($repo['name'] ?? '', $name) !== 0) {
            abort(404, 'GitHub repository not found.');
        }
    }

    /**
     * @param  callable(): array<string, mixed>  $fetch
     * @return array<string, mixed>
     */
    private function cached(string $key, callable $fetch): array
    {
        $key = self::PREFIX.$key;
        $cached = Cache::get($key);
        if (is_array($cached)) {
            return $cached;
        }
        // Serialize cache misses across all keys; shared cache store required in multi-worker deployment.
        $result = Cache::lock(self::PREFIX.'upstream', 30)->get(function () use ($key, $fetch) {
            $cached = Cache::get($key);
            if (is_array($cached)) {
                return $cached;
            }
            $result = $fetch();
            Cache::put($key, $result, 300);

            return $result;
        });
        if ($result === false) {
            throw new HttpException(429, 'GitHub lookup busy. Try again shortly.', null, ['Retry-After' => '3']);
        }

        return $result;
    }

    /**
     * @param  array<string, string>  $variables
     * @return array<string, mixed>
     */
    private function query(string $query, array $variables): array
    {
        $blockedUntil = (int) Cache::get(self::PREFIX.'blocked-until', 0);
        if ($blockedUntil > time()) {
            throw new HttpException(429, 'GitHub rate limit reached. Try again later.', null, ['Retry-After' => (string) ($blockedUntil - time())]);
        }
        $token = config('services.github.token');
        if (! is_string($token) || trim($token) === '') {
            abort(503, 'GitHub service unavailable.');
        }
        // Cap distinct cache-miss upstream calls independently of individual visitors.
        $minuteExhausted = RateLimiter::tooManyAttempts(self::PREFIX.'minute', 30);
        $hourExhausted = RateLimiter::tooManyAttempts(self::PREFIX.'hour', 1200);
        if ($minuteExhausted || $hourExhausted) {
            // Only an exhausted budget prevents the next request. Other active timers
            // must not turn a short per-minute cooldown into an hour-long one.
            $delay = max(
                1,
                $minuteExhausted ? RateLimiter::availableIn(self::PREFIX.'minute') : 0,
                $hourExhausted ? RateLimiter::availableIn(self::PREFIX.'hour') : 0,
            );
            throw new HttpException(429, 'GitHub lookup capacity reached.', null, ['Retry-After' => (string) $delay]);
        }
        RateLimiter::hit(self::PREFIX.'minute', 60);
        RateLimiter::hit(self::PREFIX.'hour', 3600);
        try {
            $deadline = microtime(true) + 8;
            $response = Http::withToken($token)->acceptJson()->connectTimeout(3)->timeout(8)->withoutRedirecting()
                ->withOptions(['stream' => true, 'read_timeout' => 3])
                ->post('https://api.github.com/graphql', ['query' => $query, 'variables' => $variables]);
            $body = $response->toPsrResponse()->getBody();
            $raw = '';
            while (! $body->eof() && strlen($raw) <= 1048576) {
                if (microtime(true) >= $deadline) {
                    $body->close();
                    abort(503, 'GitHub request timed out.');
                }
                $chunk = $body->read(min(65536, 1048577 - strlen($raw)));
                if ($chunk === '') {
                    break;
                }
                $raw .= $chunk;
            }
            $body->close();
            if (strlen($raw) > 1048576) {
                abort(503, 'GitHub response exceeds the size limit.');
            }
            $json = json_decode($raw, true);
        } catch (ConnectionException|\RuntimeException $e) {
            // No upstream exception, request headers or token data should be logged or returned.
            abort(503, 'GitHub service unavailable.');
        }
        $remaining = $response->header('X-RateLimit-Remaining');
        $retry = $response->header('Retry-After');
        $reset = $response->header('X-RateLimit-Reset');
        $errors = is_array($json['errors'] ?? null) ? $json['errors'] : [];
        $rateError = collect($errors)->contains(fn ($error) => is_array($error) && (str_contains(strtolower((string) ($error['message'] ?? '')), 'rate limit') || ($error['type'] ?? '') === 'RATE_LIMITED'));
        if ($remaining === '0' || $retry !== '' || $rateError || in_array($response->status(), [403, 429], true)) {
            $delay = max(60, ctype_digit($retry) ? (int) $retry : 0, $remaining === '0' && ctype_digit($reset) ? (int) $reset - time() : 0);
            Cache::put(self::PREFIX.'blocked-until', time() + $delay, $delay);
            // A final successful request may still be used, but no new upstream request until reset.
            if (! $response->successful() || $errors || ! is_array($json['data'] ?? null)) {
                throw new HttpException(429, 'GitHub rate limit reached. Try again later.', null, ['Retry-After' => (string) $delay]);
            }
        }
        if ($response->status() === 404 || collect($errors)->contains(fn ($error) => ($error['type'] ?? '') === 'NOT_FOUND')) {
            abort(404, 'GitHub resource not found.');
        }
        if (! $response->successful() || $errors || ! is_array($json['data'] ?? null)) {
            abort(503, 'GitHub service unavailable.');
        }

        return $json['data'];
    }
}
