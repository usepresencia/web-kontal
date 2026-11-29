'use client';

import { ListPill, PagedList } from '@/lib/_components/paged-list';
import type { Page } from '@/lib/_utils/pagination';
import type { Preset } from '@/lib/api/schemas/preset';
import { SlidersHorizontal } from 'lucide-react';
import { PresetDialog } from './preset-dialog';

/** Lista paginada de presets; cada linha abre o modal de edição. */
export function PresetsTable({ page }: { page: Page<Preset> }) {
    return (
        <PagedList
            page={page}
            pageSizeLabel="Históricos padrão por página:"
            icon={() => <SlidersHorizontal className="size-4" aria-hidden="true" />}
            title={preset => preset.name}
            subtitle={preset => (
                <>
                    {preset.billingPlanName ?? 'Sem plano'}
                    {preset.description && <span className="truncate">· {preset.description}</span>}
                </>
            )}
            trailing={preset => <ListPill>{preset.isActive ? 'Ativo' : 'Inativo'}</ListPill>}
            dialog={(preset, onClose) => <PresetDialog preset={preset} onClose={onClose} />}
        />
    );
}
