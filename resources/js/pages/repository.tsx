import { Head, usePage } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import { CiStar } from "react-icons/ci";
import { FaArrowLeft } from "react-icons/fa";
import { getLangColor } from '@/lib/colors';
import { truncateNumber } from '@/lib/utils';
import type { PageProps } from '@/types';

export default function Repository() {

    const { props } = usePage<PageProps>();
    const repo = props.repo;
    const searchedUser = props.searchedUser ?? repo?.owner.login;

    if (!repo) {
        return (
            <div className="min-h-screen bg-[#FDFDFC] p-3 text-white lg:p-5 dark:bg-[#0a0a0a] flex items-center justify-center">
                <p className="text-3xl">Repository not found</p>
            </div>
        );
    }

    return (
        <>
            <Head title={repo.name} />
            <div className="min-h-screen bg-[#FDFDFC] p-3 text-[#1b1b18] lg:p-5 dark:bg-[#0a0a0a]">
                <div className="text-white mb-6">
                    <Link href={`/users/${searchedUser}`} className='flex gap-2 items-center w-fit hover:text-gray-300'>
                        <FaArrowLeft /> Back to Profile
                    </Link>
                </div>
                <div className="flex flex-col opacity-100 transition-opacity duration-750 gap-1 lg:grow starting:opacity-0 max-w-6xl mx-auto">
                    <div className="flex flex-col border border-zinc-800 rounded p-3">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                            <h1 className="text-3xl text-white font-medium break-all">
                                {repo.nameWithOwner}
                            </h1>
                            <div className="flex flex-wrap gap-4 text-white text-sm">
                                <div className="flex items-center gap-1 bg-zinc-800 px-3 py-1.5 rounded-full">
                                    <CiStar className="text-yellow-400 text-lg" />
                                    <span>{truncateNumber(repo.stargazerCount)} stars</span>
                                </div>
                                <div className="flex items-center gap-1 bg-zinc-800 px-3 py-1.5 rounded-full">
                                    <span>{truncateNumber(repo.forkCount)} forks</span>
                                </div>
                                <div className="flex items-center gap-1 bg-zinc-800 px-3 py-1.5 rounded-full">
                                    <span>{truncateNumber(repo.issues.totalCount)} issues</span>
                                </div>
                                <div className="flex items-center gap-1 bg-zinc-800 px-3 py-1.5 rounded-full">
                                    <span>{truncateNumber(repo.defaultBranchRef.target.history.totalCount)} commits</span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-6">
                            <h2 className="text-2xl text-white mb-2 ">About</h2>
                            {repo.description ? (
                                <p className="text-gray-400 text-lg leading-relaxed">
                                    {repo.description}
                                </p>
                            ) : (
                                <p className="text-gray-500 italic">
                                    No description provided.
                                </p>
                            )}

                            <div className="mt-4 text-sm text-gray-400 flex gap-6">
                                <span>
                                    Default: <strong>{repo.defaultBranchRef.name}</strong>
                                </span>

                                <span>
                                    Latest activity: <strong>{repo.latest_branch}</strong>
                                </span>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-8 pt-6 border-t border-zinc-800">
                            {Object.entries(repo.languages) && (
                                <>
                                    <div className="flex flex-wrap gap-2">
                                        {Object.entries(repo.languages).map(([language, percentage]) => (
                                            <span key={language} className={`px-3 py-1 text-sm font-medium rounded ${getLangColor(language)}`}> 
                                                {language} · {percentage}%
                                            </span>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>


                        <div className="mt-8 flex gap-4">
                            <a
                                href={repo.url}
                                target="_blank"
                                rel="noreferrer"
                                className="bg-white text-black px-4 py-2 rounded font-medium hover:bg-gray-200 transition-colors"
                            >
                                View on GitHub
                            </a>
                            {repo.homepageUrl && (
                                <a
                                    href={repo.homepageUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="border border-zinc-700 text-white px-4 py-2 rounded font-medium hover:bg-zinc-800 transition-colors"
                                >
                                    Homepage
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
