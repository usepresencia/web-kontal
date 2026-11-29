'use client';

import { cn } from '@/lib/_utils/cn';
import { ChevronDown } from 'lucide-react';
import { useId, type ReactNode } from 'react';

/** Card expansível de uma integração: logo, nome, estado e, aberto, o painel de configuração. */
export function IntegrationCard({
    logo,
    name,
    description,
    status,
    badge,
    expanded,
    onToggle,
    children,
}: {
    logo: ReactNode;
    name: string;
    description: string;
    /** Estado da integração, em texto curto ("Conectado · Sandbox"). */
    status: string;
    /** Aviso opcional ao lado do estado (por exemplo, "2 pendências"). */
    badge?: ReactNode;
    expanded: boolean;
    onToggle: () => void;
    children: ReactNode;
}) {
    const panelId = useId();
    return (
        <div className="bg-background min-w-0 rounded-2xl">
            <button
                type="button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={onToggle}
                className="focus-visible:ring-ring flex w-full min-w-0 items-center gap-3 rounded-2xl p-4 text-left focus-visible:ring-2 focus-visible:outline-none"
            >
                <span className="size-11 shrink-0 overflow-hidden rounded-2xl shadow-sm">
                    {logo}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="font-display text-foreground block truncate text-base font-semibold">
                        {name}
                    </span>
                    <span className="text-muted-foreground block truncate text-xs">
                        {description}
                    </span>
                </span>
                <span className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                    {badge}
                    <span className="bg-card text-foreground rounded-full px-3 py-1 text-xs font-medium shadow-sm">
                        {status}
                    </span>
                </span>
                <ChevronDown
                    className={cn(
                        'text-muted-foreground size-4 shrink-0 transition-transform',
                        expanded && 'rotate-180',
                    )}
                    aria-hidden="true"
                />
            </button>
            {expanded && (
                <div id={panelId} className="min-w-0 px-4 pb-4">
                    <div className="bg-card min-w-0 rounded-2xl p-4">{children}</div>
                </div>
            )}
        </div>
    );
}
