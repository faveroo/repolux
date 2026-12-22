import { Head, useForm } from '@inertiajs/react';
import { ArrowRight, BookOpen, Search, Users } from 'lucide-react';
import type { FormEvent } from 'react';
import { ExplorerShell } from '@/components/ExplorerShell';

export default function Main() {
    const { data, setData, post, errors, processing } = useForm({
        username: '',
    });
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        post('/search');
    }

    return (
        <ExplorerShell>
            <Head title="Explorar perfis" />
            <section className="home-hero">
                <div className="home-copy">
                    <h1>
                        Encontre projetos
                        <br />
                        no GitHub.
                    </h1>
                    <p>
                        Encontre um perfil público do GitHub e explore seus
                        projetos, linguagens e repositórios em um só lugar.
                    </p>
                    <form onSubmit={handleSubmit} className="search-form">
                        <label htmlFor="username">Perfil ou repositório</label>
                        <div className="search-controls">
                            <div className="search-input">
                                <Search size={20} aria-hidden="true" />
                                <input
                                    id="username"
                                    name="username"
                                    value={data.username}
                                    onChange={(e) =>
                                        setData('username', e.target.value)
                                    }
                                    required
                                    autoCapitalize="none"
                                    autoCorrect="off"
                                    spellCheck={false}
                                    maxLength={128}
                                    placeholder="ex.: torvalds"
                                    aria-invalid={!!errors.username}
                                    aria-describedby={
                                        errors.username
                                            ? 'username-error'
                                            : 'username-hint'
                                    }
                                />
                            </div>
                            <button
                                className="primary"
                                disabled={processing}
                                type="submit"
                            >
                                {processing ? 'Buscando…' : 'Explorar'}{' '}
                                <ArrowRight size={18} aria-hidden="true" />
                            </button>
                        </div>
                        {errors.username ? (
                            <p
                                id="username-error"
                                role="alert"
                                className="error-text"
                            >
                                {errors.username}
                            </p>
                        ) : (
                            <p id="username-hint" className="muted">
                                Informe o login, owner/repo ou o link de um
                                perfil ou repositório no GitHub.
                            </p>
                        )}
                    </form>
                </div>
                <div className="home-index">
                    <p className="eyebrow">O que você pode explorar</p>
                    <div>
                        <Users aria-hidden="true" />
                        <span>
                            <strong>Perfis</strong>
                            <small>Informações públicas e organizações.</small>
                        </span>
                    </div>
                    <div>
                        <BookOpen aria-hidden="true" />
                        <span>
                            <strong>Repositórios</strong>
                            <small>Projetos, linguagens e documentação.</small>
                        </span>
                    </div>
                    <div>
                        <Search aria-hidden="true" />
                        <span>
                            <strong>Busca</strong>
                            <small>Encontre os projetos que interessam.</small>
                        </span>
                    </div>
                </div>
            </section>
        </ExplorerShell>
    );
}
