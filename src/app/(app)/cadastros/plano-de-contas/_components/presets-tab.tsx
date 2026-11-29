import { EmptyState } from '@/lib/_components/empty-state';
import { FilterButton } from '@/lib/_components/filter-button';
import { FilterForm } from '@/lib/_components/filter-form';
import { SearchFilterField } from '@/lib/_components/list-filters';
import { parseListQuery } from '@/lib/_utils/pagination';
import { apiFetch } from '@/lib/api/client';
import { planPageSchema } from '@/lib/api/schemas/billing';
import { presetPageSchema } from '@/lib/api/schemas/preset';
import { NewPresetDialog } from './new-preset-dialog';
import { PresetsTable } from './presets-table';

/** Aba "Presets": os históricos padrão (contas por papel) e o botão de novo preset. */
export async function PresetsTab({
    searchParams,
}: {
    searchParams: Record<string, string | string[] | undefined>;
}) {
    const { search, params } = parseListQuery(searchParams);

    const [presets, plans] = await Promise.all([
        apiFetch(`/presets?${params}`, presetPageSchema),
        apiFetch('/billing-plans?page=1&pageSize=100', planPageSchema),
    ]);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <FilterForm className="flex flex-wrap items-end gap-3">
                    {/* Preserva a aba ativa ao submeter o formulário */}
                    <input type="hidden" name="aba" value="presets" />
                    <SearchFilterField
                        defaultValue={search ?? undefined}
                        placeholder="Nome do histórico padrão"
                    />
                    <FilterButton />
                </FilterForm>
                <NewPresetDialog plans={plans.items} />
            </div>
            {presets.items.length === 0 ? (
                <EmptyState
                    title="Nenhum histórico padrão encontrado"
                    description="Crie um histórico padrão para definir as contas de cada tipo de lançamento."
                />
            ) : (
                <PresetsTable page={presets} />
            )}
        </div>
    );
}
