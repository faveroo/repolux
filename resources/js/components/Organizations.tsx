import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from '@inertiajs/react';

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
    
    return (
        <div className={`text-white mt-2`}>
            <button
                onClick={() => setOpen(!open)}
                className="flex p-2 items-center justify-between w-full hover:cursor-pointer border border-zinc-800"
            >
                <h2 className="text-md font-semibold">
                    ORGANIZATIONS ({organizations.nodes.length})
                </h2>

                <ChevronDown
                    className={`transition-transform duration-300 ${
                        open ? 'rotate-180' : ''
                    }`}
                />
            </button>

            <AnimatePresence mode='wait'>
                {open && (
                    <>
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{
                                height: { duration: 0.3 },
                                opacity: { duration: 0.2 }
                            }}
                            className="overflow-hidden"
                        >
                            <div className="">
                                {organizations.nodes.map((org, index) => (
                                    <motion.div
                                        key={org.login}
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{
                                            delay: index * 0.05
                                        }}
                                        className="flex items-center gap-3 p-2 border-x border-b border-zinc-800"
                                    >
                                        <img
                                            src={org.avatarUrl}
                                            alt={org.login}
                                            className="w-8 h-8 rounded"
                                        />

                                        <Link href={`/users/${org.login}`} className='hover:cursor-pointer hover:underline'> 
                                            <span>{org.login}</span>
                                        </Link>
                                    </motion.div>
                                ))}
                            </div>
                        </motion.div>
                        </>
                )}
            </AnimatePresence>
        </div>
    );
}