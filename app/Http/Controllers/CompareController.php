<?php

namespace App\Http\Controllers;

use App\Services\GithubService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Inertia\Response;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

class CompareController extends Controller
{
    public function __invoke(Request $request, GithubService $github): Response
    {
        $requested = $request->query('repos');
        $healthRequested = $request->query('health') === '1';
        $radarRequested = $request->query('radar') === '1';

        if ($requested === null) {
            return inertia('compare', ['requested' => [], 'results' => [], 'inputError' => null, 'radarRequested' => $radarRequested, 'healthRequested' => $healthRequested]);
        }

        $validator = Validator::make(['repos' => $requested], [
            'repos' => ['required', 'array', 'list', 'min:2', 'max:3'],
            'repos.*' => ['required', 'string', 'max:140', 'distinct:ignore_case', 'regex:/\A[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?\/(?!\.{1,2}\z)[A-Za-z0-9_.-]{1,100}\z/'],
        ]);

        if ($validator->fails()) {
            return inertia('compare', [
                'requested' => [],
                'results' => [],
                'radarRequested' => $radarRequested,
                'healthRequested' => $healthRequested,
                'inputError' => 'Informe dois ou três repositórios públicos distintos no formato proprietário/repositório.',
            ]);
        }

        $results = [];
        $deferred = false;

        // Keep requests sequential; an upstream budget failure stops the rest.
        foreach ($requested as $path) {
            $result = ['requested' => $path, 'status' => 'unavailable', 'evidence' => null];

            if ($deferred) {
                $results[] = [...$result, 'status' => 'deferred'];

                continue;
            }

            try {
                [$owner, $name] = explode('/', $path, 2);
                $repo = match (true) {
                    $radarRequested => $github->getRepository($owner, $name, false, $healthRequested, true),
                    $healthRequested => $github->getRepository($owner, $name, false, true),
                    default => $github->getRepository($owner, $name, false),
                };

                // Require the public-only service contract. Do not expose its README or other fields.
                $result = [...$result, 'status' => 'available', 'evidence' => [
                    'health' => $repo['health'] ?? null,
                    'radar' => $repo['radar'] ?? null,
                    'stars' => $repo['stargazerCount'] ?? null,
                    'forks' => $repo['forkCount'] ?? null,
                    'openIssues' => data_get($repo, 'issues.totalCount'),
                    'pushedAt' => $repo['pushedAt'] ?? null,
                    'observedAt' => $repo['observedAt'] ?? null,
                    'archived' => $repo['isArchived'] ?? null,
                    'fork' => $repo['isFork'] ?? null,
                    'latestRelease' => [
                        'tag' => data_get($repo, 'latestRelease.tagName'),
                        'publishedAt' => data_get($repo, 'latestRelease.publishedAt'),
                    ],
                    'license' => data_get($repo, 'licenseInfo.spdxId'),
                    'languages' => $repo['languages'] ?? null,
                ]];
            } catch (ValidationException) {
                // Never disclose whether a repository exists privately.
            } catch (HttpExceptionInterface $exception) {
                if (in_array($exception->getStatusCode(), [429, 503], true)) {
                    $result['status'] = 'deferred';
                    $deferred = true;
                } elseif ($exception->getStatusCode() !== 404) {
                    throw $exception;
                }
            }

            $results[] = $result;
        }

        return inertia('compare', ['requested' => $requested, 'results' => $results, 'inputError' => null, 'radarRequested' => $radarRequested, 'healthRequested' => $healthRequested]);
    }
}
