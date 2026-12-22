import { Head, Link } from '@inertiajs/react';
import { AlertCircle, ArrowLeft, Search } from 'lucide-react';
import { ExplorerShell } from '@/components/ExplorerShell';

type Props = { status: number; retryAfter?: string | null };

export default function ErrorPage({ status, retryAfter }: Props) {
    const title =
        status === 404
            ? 'Resultado não disponível'
            : status === 429
              ? 'Consultas temporariamente limitadas'
              : 'GitHub indisponível';
    const detail =
        status === 404
            ? 'Confira o endereço. O Repolux exibe apenas recursos públicos que puderam ser encontrados.'
            : status === 429
              ? 'O limite de consultas foi atingido. Aguarde antes de tentar novamente para respeitar a capacidade da API.'
              : 'Não foi possível consultar o GitHub agora. Tente novamente mais tarde.';
    const delay = retryAfter ? Number(retryAfter) : NaN;

    return (
        <ExplorerShell>
            <Head title={title} />
            <section className="panel empty" aria-label="Erro de consulta">
                <AlertCircle size={30} aria-hidden="true" />
                <p className="eyebrow">{status}</p>
                <h1>{title}</h1>
                <p>{detail}</p>
                {Number.isFinite(delay) && delay > 0 && (
                    <p className="muted">
                        Aguarde cerca de {Math.ceil(delay / 60)} min antes de
                        uma nova consulta.
                    </p>
                )}
                <div className="flex flex-wrap justify-center gap-3">
                    <Link href="/" className="primary">
                        <Search size={16} aria-hidden="true" /> Nova busca{' '}
                        <ArrowLeft size={16} aria-hidden="true" />
                    </Link>
                    <Link href="/compare" className="secondary">
                        Comparar repositórios
                    </Link>
                </div>
            </section>
        </ExplorerShell>
    );
}
