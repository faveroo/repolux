import { Head, usePage } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import type { PageProps } from '@/types';



export default function Profile() {
    const { props } = usePage<PageProps>();
    const user = props.user;
    const repos = props.user.repos;
    const classCompany = user.company ? '' : 'text-gray-400';
    return (
        <>
            <Head title="GitHub Profile" />
            <div className="min-h-screen bg-[#FDFDFC] p-6 text-[#1b1b18] lg:p-8 dark:bg-[#0a0a0a]">
                <div className="flex opacity-100 transition-opacity duration-750 lg:grow starting:opacity-0">
                    <div className="flex flex-col p-3 border border-gray-800">
                        <img className="rounded-full" src={user.avatar_url} alt="Github avatar url"/>

                        <div className="flex flex-col items-center justify-center text-white p-3 uppercase tracking-wide">
                            <span className="text-sm">{ user.name ?? user.login }</span>
                            <span className={cn('text-sm font-mono my-1 uppercase', classCompany)}>{ user.company ?? 'Sem organização'}</span>
                        </div>
                    </div>
                    <div className="border w-full border-green-400 p-5">
                        {repos.length === 0 ? (
                            <div className="flex items-center justify-center h-full">
                                <p className="text-3xl text-gray-400 text-center">Usuário sem repositórios</p>
                            </div>
                        ) : (
                            <>
                                <span className="text-2xl text-white tracking-widest underline underline-offset-5">Repositories</span>
                                {repos.map((repo) => (
                                    <div className="container text-xs m-1 p-1 rounded border">
                                        <a href={repo.html_url}>
                                            <span className='text-white'>{ repo.name }</span>
                                        </a>
                                    </div>
                                ))}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
