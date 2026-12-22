import { BookOpen } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export function safeMarkdownUrl(value: string, base: string) {
    try {
        const url = new URL(value, base);

        return url.protocol === 'https:' && !url.username && !url.password
            ? url.href
            : '';
    } catch {
        return '';
    }
}
export function Readme({
    text,
    baseUrl,
}: {
    text: string | null;
    baseUrl: string;
}) {
    return (
        <section className="panel readme">
            <header className="panel-header">
                <h2>
                    <BookOpen size={19} aria-hidden="true" /> README
                </h2>
                <span className="muted">Visualização segura</span>
            </header>
            <div className="readme-body prose max-w-none prose-invert">
                <p className="readme-note">
                    HTML e imagens externas não são carregados. Consulte o
                    GitHub para ver a versão original.
                </p>
                {text ? (
                    <ReactMarkdown
                        skipHtml
                        remarkPlugins={[remarkGfm]}
                        urlTransform={(url) => safeMarkdownUrl(url, baseUrl)}
                        components={{
                            img: ({ alt }) => (
                                <span className="muted">
                                    [Imagem: {alt || 'sem descrição'}]
                                </span>
                            ),
                            a: ({ href, children }) =>
                                href ? (
                                    <a
                                        href={href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        {children}
                                    </a>
                                ) : (
                                    <span>{children}</span>
                                ),
                        }}
                    >
                        {text.slice(0, 120_000)}
                    </ReactMarkdown>
                ) : (
                    <p>Nenhum README disponível.</p>
                )}
                {text && text.length > 120_000 && (
                    <p className="muted">
                        Prévia limitada a 120.000 caracteres.
                    </p>
                )}
            </div>
        </section>
    );
}
