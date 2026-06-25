import { Head, usePage } from '@inertiajs/react';
import { cn, truncateNumber } from '@/lib/utils';
import type { PageProps } from '@/types';
import { CiStar } from "react-icons/ci";
import { FaArrowLeft } from "react-icons/fa";
import { Link } from '@inertiajs/react';

const languageColors: Record<string, string> = {
    JavaScript: "bg-yellow-400 text-black",
    TypeScript: "bg-blue-500 text-white",
    Python:     "bg-blue-700 text-white",
    PHP:        "bg-indigo-400 text-white",
    Java:       "bg-red-500 text-white",
    "C#":       "bg-green-600 text-white",
    "C++":      "bg-pink-500 text-white",
    Ruby:       "bg-red-600 text-white",
    Go:         "bg-cyan-400 text-black",
    Rust:       "bg-orange-600 text-white",
    HTML:       "bg-orange-500 text-white",
    CSS:        "bg-purple-500 text-white",
    Dart:       "bg-sky-400 text-black",
    Swift:      "bg-orange-400 text-white",
    Kotlin:     "bg-violet-500 text-white",
};

const getLangColor = (lang: string) =>
    languageColors[lang] ?? "bg-gray-500 text-white";

export default function Repository() {

    const { props } = usePage<PageProps>();
    const repo = props.repo;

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
                    <Link href={`/users/${repo.owner.login}`} className='flex gap-2 items-center w-fit hover:text-gray-300'>
                        <FaArrowLeft /> Back to Profile
                    </Link>
                </div>
                <div className="flex flex-col opacity-100 transition-opacity duration-750 gap-1 lg:grow starting:opacity-0 max-w-6xl mx-auto">
                    <div className="flex flex-col border border-zinc-800 rounded p-3">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                            <h1 className="text-3xl text-white font-medium break-all">
                                {repo.full_name}
                            </h1>
                            <div className="flex flex-wrap gap-4 text-white text-sm">
                                <div className="flex items-center gap-1 bg-zinc-800 px-3 py-1.5 rounded-full">
                                    <CiStar className="text-yellow-400 text-lg" />
                                    <span>{truncateNumber(repo.stargazers_count)} stars</span>
                                </div>
                                <div className="flex items-center gap-1 bg-zinc-800 px-3 py-1.5 rounded-full">
                                    <span>{truncateNumber(repo.forks_count)} forks</span>
                                </div>
                                <div className="flex items-center gap-1 bg-zinc-800 px-3 py-1.5 rounded-full">
                                    <span>{truncateNumber(repo.open_issues_count)} issues</span>
                                </div>
                                <div className="flex items-center gap-1 bg-zinc-800 px-3 py-1.5 rounded-full">
                                    <span>{truncateNumber(repo.total_count)} commits</span>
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
                        </div>

                        <div className="flex flex-wrap gap-3 mt-8 pt-6 border-t border-zinc-800">
                            {repo.language && (
                                <span className={`px-3 py-1 text-sm font-medium rounded ${getLangColor(repo.language)}`}>
                                    {repo.language}
                                </span>
                            )}
                            <span className="px-3 py-1 text-sm font-medium rounded bg-zinc-800 text-gray-300">
                                Default branch: {repo.default_branch}
                            </span>
                        </div>

                        <div className="mt-8 flex gap-4">
                            <a
                                href={repo.html_url}
                                target="_blank"
                                rel="noreferrer"
                                className="bg-white text-black px-4 py-2 rounded font-medium hover:bg-gray-200 transition-colors"
                            >
                                View on GitHub
                            </a>
                            {repo.homepage && (
                                <a
                                    href={repo.homepage}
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
