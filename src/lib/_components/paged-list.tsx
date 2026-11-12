'use client';

import { Divider } from '@/lib/_components/divider';
import { Pagination } from '@/lib/_components/pagination';
import { usePaginationQuery } from '@/lib/_hooks/use-pagination-query';
import type { Page } from '@/lib/_utils/pagination';
import { ChevronRight } from 'lucide-react';
import { useState, type ReactNode } from 'react';

/** Etiqueta pequena usada nas linhas das listagens. */
export function ListPill({ children }: { children: ReactNode }) {
    return <span className="bg-muted rounded-full px-2 py-0.5 text-[11px]">{children}</span>;
}

interface PagedListProps<T extends { id: string }> {
    page: Page<T>;
    pageSizeLabel: string;
    icon: (item: T) => ReactNode;
    title: (item: T) => ReactNode;
    subtitle: (item: T) => ReactNode;
    trailing?: (item: T) => ReactNode;
    dialog: (selected: T | null, onClose: () => void) => ReactNode;
}

/** Lista paginada no padrão das telas de cadastro; cada linha seleciona o item e abre o modal informado. */
export function PagedList<T extends { id: string }>({
    page,
    pageSizeLabel,
    icon,
    title,
    subtitle,
    trailing,
    dialog,
}: PagedListProps<T>) {
    const pagination = usePaginationQuery();
    const [selected, setSelected] = useState<T | null>(null);

    return (
        <section className="bg-card space-y-4 rounded-2xl p-5 shadow-sm">
            <ul className="space-y-1">
                {page.items.map((item, index) => (
                    <li key={item.id}>
                        {index > 0 && <Divider className="my-1 mr-3 ml-12" />}
                        <button
                            type="button"
                            onClick={() => setSelected(item)}
                            aria-haspopup="dialog"
                            className="group hover:bg-muted/50 focus-visible:ring-ring -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-3 rounded-xl px-3 py-2 text-left focus-visible:ring-2 focus-visible:outline-none"
                        >
                            <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full">
                                {icon(item)}
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-foreground truncate text-sm font-medium">
                                    {title(item)}
                                </p>
                                <p className="text-muted-foreground flex items-center gap-2 text-xs">
                                    {subtitle(item)}
                                </p>
                            </div>
                            {trailing?.(item)}
                            <ChevronRight
                                className="text-muted-foreground size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                                aria-hidden="true"
                            />
                        </button>
                    </li>
                ))}
            </ul>
            <Pagination
                page={page.page}
                pageSize={page.pageSize}
                total={page.total}
                onPageChange={pagination.onPageChange}
                onPageSizeChange={pagination.onPageSizeChange}
                pageSizeLabel={pageSizeLabel}
            />
            {dialog(selected, () => setSelected(null))}
        </section>
    );
}
