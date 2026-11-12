'use client';

import { ListPill, PagedList } from '@/lib/_components/paged-list';
import { formatAmount } from '@/lib/_utils/money';
import type { Page } from '@/lib/_utils/pagination';
import { formatDate } from '@/lib/_utils/title-labels';
import type { JournalDetail } from '@/lib/api/schemas/journal';
import { BookOpen, Clock } from 'lucide-react';
import { REFERENCE_LABELS } from '../_utils/reference-labels';
import { EntryDialog } from './entry-dialog';

/** Lista paginada de lançamentos contábeis; cada linha abre o modal de detalhes. */
export function EntriesTable({ page }: { page: Page<JournalDetail> }) {
    return (
        <PagedList
            page={page}
            pageSizeLabel="Lançamentos por página:"
            icon={() => <BookOpen className="size-4" aria-hidden="true" />}
            title={entry => entry.description}
            subtitle={entry => (
                <>
                    Nº {entry.number}
                    <ListPill>
                        {REFERENCE_LABELS[entry.referenceType ?? ''] ?? entry.referenceType ?? '—'}
                    </ListPill>
                </>
            )}
            trailing={entry => (
                <div className="flex flex-col items-end gap-0.5">
                    <span className="text-foreground text-sm font-semibold">
                        {formatAmount(entry.totalDebits)}
                    </span>
                    <span className="text-muted-foreground flex items-center gap-1 text-xs">
                        <Clock className="size-3" aria-hidden="true" />
                        {formatDate(entry.date)}
                    </span>
                </div>
            )}
            dialog={(entry, onClose) => <EntryDialog entry={entry} onClose={onClose} />}
        />
    );
}
