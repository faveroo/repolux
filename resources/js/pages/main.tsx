import { Head } from '@inertiajs/react';
import { useForm } from '@inertiajs/react';

export default function Main() {
    const { data, setData, post, processing, reset, errors, hasErrors, clearErrors } = useForm({
        username: ''
    });
    function handleSubmit(e: React.SubmitEvent) {
        e.preventDefault();
        post('/search');
    }
    return (
        <>
            <Head title="Main" />
            <div className="flex min-h-screen flex-col items-center bg-[#FDFDFC] p-6 text-[#1b1b18] lg:justify-center lg:p-8 dark:bg-[#0a0a0a]">
                <div className="flex flex-col w-full items-center justify-center opacity-100 transition-opacity duration-750 lg:grow starting:opacity-0">
                    <span className="text-white text-2xl tracking-wider uppercase">Github - Profiles</span>
                    <div className="">
                        <form onSubmit={handleSubmit}>
                            <div className="space-x-3 p-5">
                                <input
                                    type="text"
                                    value={data.username}
                                    onChange={e => setData('username', e.target.value)}
                                    placeholder="Username"
                                    className={`border border-white text-white rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-stone-500 transition-colors ${errors.username ? 'ring-2 ring-red-500' : ''}`}
                                />

                                <button type='submit' className='bg-white p-3.5 rounded font-bold'>Pesquisar</button>

                                <div className="mt-2">
                                    {errors.username && (
                                        <div className="text-red-500 text-sm mt-1 space-y-1">
                                                <p>{errors.username}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </>
    );
}
