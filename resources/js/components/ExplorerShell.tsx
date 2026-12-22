import { Link } from '@inertiajs/react';
import { GitBranch, Search } from 'lucide-react';
import type { ReactNode } from 'react';

export function ExplorerShell({ children }: { children: ReactNode }) {
    return (
        <div className="explorer">
            <a href="#content" className="skip-link">
                Ir ao conteúdo
            </a>
            <header className="site-header">
                <div className="site-header-inner">
                    <Link href="/" className="brand">
                        <GitBranch size={24} aria-hidden="true" />
                        <span>
                            Repo<span className="brand-accent">lux</span>
                        </span>
                    </Link>
                    <nav className="header-links" aria-label="Navegação">
                        <Link href="/compare" className="nav-search">
                            Comparar
                        </Link>
                        <Link href="/" className="nav-search">
                            <Search size={18} aria-hidden="true" />{' '}
                            <span>Nova busca</span>
                        </Link>
                    </nav>
                </div>
            </header>
            <main id="content" className="site-content">
                {children}
            </main>
            <footer className="site-footer">
                Repolux{' '}
                <span>Explorador independente · Dados públicos do GitHub</span>
            </footer>
        </div>
    );
}
export function publicUrl(value: string | null | undefined, host?: string) {
    if (!value) {
        return undefined;
    }

    try {
        const url = new URL(value);

        return url.protocol === 'https:' &&
            !url.username &&
            !url.password &&
            (!host || url.hostname === host)
            ? url.href
            : undefined;
    } catch {
        return undefined;
    }
}
export const pathSegment = (value: string) => encodeURIComponent(value);
export const numberLabel = (value: number | null | undefined) =>
    value == null ? '—' : new Intl.NumberFormat('pt-BR').format(value);

export function dateLabel(value?: string | null) {
    if (!value) {
        return 'Não informado';
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? 'Não informado'
        : new Intl.DateTimeFormat('pt-BR', {
              dateStyle: 'medium',
              timeZone: 'UTC',
          }).format(date);
}
