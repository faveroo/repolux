import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

interface Readme {
    text: string|null
}



export function Readme({ text }: Readme) {
    const [open, setOpen] = useState(false);
   
    return (
        <div className={`text-white mt-2`}>
            <button
                onClick={() => setOpen(!open)}
                className="flex gap-2 items-center justify-center p-2 w-full hover:cursor-pointer border border-zinc-800"
            >
                <h2 className="text-md font-semibold">
                    README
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
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="prose prose-invert max-w-none gap-3 max-h-90 overflow-y-auto p-2 border-x border-b border-zinc-800"
                            >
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
                                    {text}
                                </ReactMarkdown>
                            </motion.div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}