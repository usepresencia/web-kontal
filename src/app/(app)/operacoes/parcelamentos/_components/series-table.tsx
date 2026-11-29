'use client';

import { ListPill, PagedList } from '@/lib/_components/paged-list';
import type { Page } from '@/lib/_utils/pagination';
import { SERIES_FREQUENCY_LABELS, SERIES_KIND_LABELS, formatDate } from '@/lib/_utils/title-labels';
import type { Series } from '@/lib/api/schemas/title';
import { Clock, Repeat } from 'lucide-react';
import { SeriesDialog } from './series-dialog';

/** Lista paginada de parcelamentos; cada linha abre o modal de detalhes. */
export function SeriesTable({ page }: { page: Page<Series> }) {
    return (
        <PagedList
            page={page}
            pageSizeLabel="Parcelamentos por página:"
            icon={() => <Repeat className="size-4" aria-hidden="true" />}
            title={series => series.baseDescription}
            subtitle={series => (
                <>
                    {SERIES_KIND_LABELS[series.kind]}
                    {series.frequency && (
                        <ListPill>
                            {SERIES_FREQUENCY_LABELS[
                                series.frequency as keyof typeof SERIES_FREQUENCY_LABELS
                            ] ?? series.frequency}
                        </ListPill>
                    )}
                </>
            )}
            trailing={series => (
                <div className="flex flex-col items-end gap-0.5">
                    <span className="text-foreground text-sm font-semibold">
                        {series.totalCount === null
                            ? 'Sem fim'
                            : `${series.totalCount} ocorrências`}
                    </span>
                    <span className="text-muted-foreground flex items-center gap-1 text-xs">
                        <Clock className="size-3" aria-hidden="true" />
                        Desde {formatDate(series.firstExpirationDate)}
                    </span>
                </div>
            )}
            dialog={(series, onClose) => <SeriesDialog series={series} onClose={onClose} />}
        />
    );
}
