import { Head, usePage } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import { CiStar } from "react-icons/ci";
import { FaArrowLeft } from "react-icons/fa";
import { getLangColor } from '@/lib/colors';
import { truncateNumber, capitalize } from '@/lib/utils';
import type { RepositoryType } from '@/types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { useState } from 'react';


export default function Repository() {
    const [expanded, setExpanded] = useState(false);
    const { props } = usePage<RepositoryType>();
    const repo = props.repo;
    const searchedUser = props.searchedUser ? props.searchedUser : repo.owner.login;

    if (!repo) {
        return (
            <div className="min-h-screen bg-[#FDFDFC] p-3 text-white lg:p-5 dark:bg-[#0a0a0a] flex items-center justify-center">
                <p className="text-3xl">Repository not found</p>
            </div>
        );
    }

    return (
        <>
            <Head title={`${capitalize(searchedUser)} - ${repo.name}`} />
            <div className="min-h-screen bg-[#FDFDFC] p-3 text-[#1b1b18] lg:p-5 dark:bg-[#0a0a0a]">
                <div className="text-white mb-6">
                    <Link href={`/users/${searchedUser}`} className='flex gap-2 items-center w-fit hover:text-gray-300'>
                        <FaArrowLeft /> Back to Profile
                    </Link>
                </div>
                <div className="flex flex-col opacity-100 transition-opacity duration-750 gap-1 lg:grow starting:opacity-0 max-w-6xl max-h-max mx-auto">
                    <div className="flex flex-col border border-zinc-800 rounded p-3">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                            <h1 className="text-3xl text-white font-medium break-all">
                                <a 
                                    href={repo.url}
                                    className='hover:underline'
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    {repo.nameWithOwner}
                                </a>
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

                        <div className="flex gap-3 mt-8 py-4 px-2 border-t border-zinc-800">
                            {Object.entries(repo.languages) && (
                                <>
                                    <div className="flex flex-wrap gap-2 w-full">
                                        {Object.entries(repo.languages).map(([language, percentage]) => (
                                            <span key={language} className={`px-3 py-1 text-sm font-medium rounded flex items-center ${getLangColor(language)}`}> 
                                                {language} · {percentage}%
                                            </span>
                                        ))}
                                    </div>
                                </>
                            )}
                            
                            {repo.homepageUrl && (
                                <div className="flex">
                                    <a
                                        href={repo.homepageUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="border border-zinc-700 text-white px-4 py-2 rounded font-medium hover:bg-zinc-800 transition-colors"
                                    >
                                        Homepage
                                    </a>
                                </div>
                            )}
                        </div>

                        
                        {repo.object?.text && (
                            <div>
                                    <> 
                                        <p className="text-center text-3xl text-white border-t pt-5 border-zinc-800 mb-4 font-bold">README</p>
                                        {/* <div className="flex flex-wrap"> */}
                                            <article className="prose prose-invert max-w-none max-h-150 overflow-y-auto bg-zinc-900 p-5 rounded">
                                                <ReactMarkdown
                                                    remarkPlugins={[remarkGfm]}
                                                    rehypePlugins={[rehypeRaw]}
                                                    components={{
                                                        img: ({ ...props }) => (
                                                            <img
                                                                {...props}
                                                                className="inline-block mr-1 my-0"
                                                            />
                                                        ),
                                                    }}
                                                >
                                                    {repo.object?.text}
                                                </ReactMarkdown>
                                            </article>
                                        {/* </div> */}
                                    </>
                            </div>
                        )}
                    </div>
                </div>
            </div>

        </>
    );
}
