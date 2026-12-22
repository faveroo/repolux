import { Link } from '@inertiajs/react';
import { pathSegment, publicUrl } from './ExplorerShell';
interface Organization {
    login: string;
    name: string | null;
    avatarUrl: string;
    url: string;
}
export function Organizations({
    organizations,
}: {
    organizations: { totalCount: number; nodes: Organization[] };
}) {
    return (
        <details className="organizations">
            <summary>Organizações ({organizations.totalCount})</summary>
            <ul>
                {organizations.nodes.map((org) => (
                    <li key={org.login}>
                        {publicUrl(
                            org.avatarUrl,
                            'avatars.githubusercontent.com',
                        ) && (
                            <img
                                src={org.avatarUrl}
                                alt=""
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                width={32}
                                height={32}
                            />
                        )}
                        <Link href={`/users/${pathSegment(org.login)}`}>
                            {org.name || org.login}
                        </Link>
                    </li>
                ))}
            </ul>
        </details>
    );
}
