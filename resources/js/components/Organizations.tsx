import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface Organization {
    login: string;
    name: string | null;
    avatarUrl: string;
    url: string;
}

interface Props {
    organizations: {
        totalCount: number;
        nodes: Organization[];
    };
}

export function Organizations({ organizations }: Props) {
    const [open, setOpen] = useState(false);
    console.log(organizations)
    return (
        <div className='text-white mt-2'>
            <button
                onClick={() => setOpen(!open)}
                className="flex p-2 items-center justify-between w-full hover:cursor-pointer border border-zinc-800"
            >
                <h2 className="text-md font-semibold">
                    ORGANIZATIONS ({organizations.nodes.length})
                </h2>

                {open ? <ChevronUp /> : <ChevronDown />}
            </button>

            {open && (
                <div className="">
                    {organizations.nodes.map(org => (
                        <div
                            key={org.login}
                            className="flex items-center gap-3 p-2 border-x border-b border-zinc-800"
                        >
                            <img
                                src={org.avatarUrl}
                                alt={org.login}
                                className="w-8 h-8 rounded"
                            />

                            <span>{org.login}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}