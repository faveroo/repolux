import { Head, usePage } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import { CiStar } from "react-icons/ci";
import { FaArrowLeft } from "react-icons/fa";
import { cn, truncateNumber } from '@/lib/utils';
import type { PageProps } from '@/types';
import { Organizations } from '@/components/Organizations';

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

export default function Profile() {
    const { props } = usePage<PageProps>();
    const user = props.user;
    const repos = props.user.repos;
    const classCompany = user?.company ? 'text-zinc-400' : 'text-gray-400';
    const isCollaborator = (owner: string) => {
        return owner !== user.login
    }

    return (
        <>
            <Head title="GitHub Profile" />
            <div className="min-h-screen bg-[#FDFDFC] p-3 text-[#1b1b18] lg:p-5 dark:bg-[#0a0a0a]">
                <div className="text-white"><Link href="/" className='flex gap-2 items-center'><FaArrowLeft /> Back </Link></div>
                <div className="flex flex-col md:flex-row opacity-100 transition-opacity duration-750 gap-3 lg:grow starting:opacity-0">
                    <div className="flex flex-col items-center border-b md:border-b-0 p-3.5 shrink min-w-0">
                        <img className="w-24 sm:w-32 md:w-40 lg:w-44 h-auto" src={user.avatarUrl} alt="Github avatar url"/>

                        <div className="flex flex-col items-center justify-center text-white p-4 uppercase tracking-wide">
                            <span className="text-sm">{ user.name ?? user.login }</span>
                            {user.company && (<span className={cn('text-xs font-mono my-1 uppercase', classCompany)}>{ user.company }</span>)}

                            <div className="grid grid-cols-12 text-white text-xs lowercase gap-5 mt-5">
                            {(user?.followers && user?.following) && (
                                <>
                                    <div className="col-span-6 flex flex-col text-center gap-1">
                                        <span>{truncateNumber(user?.followers?.totalCount)}</span>
                                        <span className=''>followers</span>
                                    </div>
                                    <div className="col-span-6 flex flex-col text-center gap-1">
                                        <span>{truncateNumber(user?.following?.totalCount)}</span>
                                        <span className=''>following</span>
                                    </div>
                                </>
                            )}
                            </div>
                        </div>

                        {user?.organizations?.totalCount > 0 ? (
                            <div className="">
                                <Organizations organizations={user.organizations} />
                            </div>
                        ) : ''}

                    </div>
                    <div className="w-full pl-3">
                        {repos.length === 0 ? (
                            <div className="flex items-center justify-center h-full">
                                <p className="text-3xl text-gray-400 text-center">Usuário sem repositórios</p>
                            </div>
                        ) : (
                            <>
                                <span className="text-2xl text-white tracking-widest underline underline-offset-5">Repositories</span>
                                <div className="flex flex-wrap w-auto gap-2 mt-5 justify-center lg:justify-start">
                                {repos.map((repo) => (
                                    <div key={repo.id} className="flex flex-col justify-between w-64 text-xs m-1rounded border border-gray-700 gap-2">

                                        {/* Repo name */}
                                        <div className="flex items-center justify-between p-2 gap-3">
                                            <Link href={`/users/${repo.owner.login}/${repo.name}`} title={repo.name} className="min-w-0" data={{ searchedUser: user.login}}>
                                                <span className="text-white hover:underline font-medium truncate block max-w-full">
                                                    {repo.name}
                                                </span>
                                            </Link>

                                            <div className="flex items-center gap-1 text-white">
                                                <span className="leading-none">{truncateNumber(repo.stargazerCount)}</span>
                                                <CiStar className="text-yellow-400" />
                                            </div>
                                        </div>

                                        {repo.description ? (
                                            <div className="text-[10px] text-white p-2 truncate" title={repo.description}>
                                                {repo.description}
                                            </div>
                                        ) : (
                                            <div className='text-[10px] text-white p-2 text-center'>
                                                Sem descrição
                                            </div>
                                        )}

                                        {repo.primaryLanguage ? (
                                            <span className={`p-1 font-medium ${getLangColor(repo.primaryLanguage.name)}`}>
                                                <div className='flex items-center justify-between'>
                                                    <span>{repo.primaryLanguage.name}</span>
                                                
                                                    <span>{isCollaborator(repo.owner.login) ? "Collaborator" : "Owner"}</span>
                                                
                                                </div>
                                            </span>
                                        ) : (
                                            <span />
                                        )}

                                    </div>
                                ))}
                            </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
