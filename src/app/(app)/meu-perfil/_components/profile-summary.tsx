import type { Me } from '@/lib/api/schemas/session';

export function ProfileSummary({
    user,
    companyName,
    roleLabel,
    planLabel = 'Não informado',
}: {
    user: Me;
    companyName: string;
    roleLabel: string;
    planLabel?: string;
}) {
    const initials = user.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part[0])
        .join('')
        .toUpperCase();

    return (
        <aside aria-label="Resumo do perfil" className="bg-card min-w-0 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-4">
                <div
                    aria-hidden="true"
                    className="bg-primary text-primary-foreground flex size-16 shrink-0 items-center justify-center rounded-full text-2xl font-semibold"
                >
                    {initials || 'U'}
                </div>
                <div className="min-w-0">
                    <h2 className="font-display text-foreground text-lg font-semibold break-words">
                        {user.name}
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm break-all">{user.email}</p>
                </div>
            </div>
            <div
                className="via-border my-6 h-px bg-linear-to-r from-transparent to-transparent"
                aria-hidden="true"
            />
            <dl className="space-y-2 text-sm">
                <div className="bg-background/70 flex items-start justify-between gap-4 rounded-2xl px-4 py-3">
                    <dt className="text-muted-foreground">Empresa</dt>
                    <dd className="text-foreground min-w-0 text-right font-medium break-words">
                        {companyName}
                    </dd>
                </div>
                <div className="flex items-start justify-between gap-4 px-4 py-3">
                    <dt className="text-muted-foreground">Plano</dt>
                    <dd className="bg-primary text-primary-foreground min-w-0 rounded-full px-3 py-1 text-right text-xs font-semibold">
                        {planLabel}
                    </dd>
                </div>
                <div className="flex items-start justify-between gap-4 px-4 py-3">
                    <dt className="text-muted-foreground">Cargo</dt>
                    <dd className="text-foreground min-w-0 text-right font-medium">{roleLabel}</dd>
                </div>
            </dl>
        </aside>
    );
}
