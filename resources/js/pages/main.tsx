import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { ArrowRight, BookOpen, Search, Users } from 'lucide-react';
import { ExplorerShell } from '@/components/ExplorerShell';

export default function Main() {
    const { data, setData, post, errors, processing } = useForm({ username: '' });
    function handleSubmit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); post('/search'); }
    return <ExplorerShell><Head title="Explorar perfis" />
        <section className="home-hero"><div className="home-copy"><p className="eyebrow"><span className="signal-dot" /> DIRETÓRIO DE DESENVOLVEDORES</p><h1>O código conta<br/>uma <em>história.</em></h1><p>Encontre um perfil público do GitHub e explore seus projetos, linguagens e repositórios em um só lugar.</p>
            <form onSubmit={handleSubmit} className="search-form">
                <label htmlFor="username">Nome de usuário ou organização</label><div className="search-controls"><div className="search-input"><Search size={20} aria-hidden="true" /><input id="username" name="username" value={data.username} onChange={e => setData('username', e.target.value)} required autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={128} placeholder="ex.: torvalds" aria-invalid={!!errors.username} aria-describedby={errors.username ? 'username-error' : 'username-hint'} /></div><button className="primary" disabled={processing} type="submit">{processing ? 'Buscando…' : 'Explorar'} <ArrowRight size={18} aria-hidden="true"/></button></div>
                {errors.username ? <p id="username-error" role="alert" className="error-text">{errors.username}</p> : <p id="username-hint" className="muted">Informe o login, @login ou link do perfil no GitHub.</p>}
            </form></div>
            <div className="home-index"><p className="eyebrow">O QUE VOCÊ PODE EXPLORAR</p><div><Users aria-hidden="true"/><span><strong>01 / Perfis</strong><small>Informações públicas e organizações.</small></span></div><div><BookOpen aria-hidden="true"/><span><strong>02 / Repositórios</strong><small>Projetos, linguagens e documentação.</small></span></div><div><Search aria-hidden="true"/><span><strong>03 / Busca</strong><small>Encontre os projetos que interessam.</small></span></div></div></section>
    </ExplorerShell>;
}
