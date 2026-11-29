import { EmptyState } from '@/lib/_components/empty-state';
import { FilterButton } from '@/lib/_components/filter-button';
import { FilterForm } from '@/lib/_components/filter-form';
import { SearchFilterField } from '@/lib/_components/list-filters';
import { parseListQuery } from '@/lib/_utils/pagination';
import { apiFetch } from '@/lib/api/client';
import { planPageSchema } from '@/lib/api/schemas/billing';
import { NewPlanDialog } from './new-plan-dialog';
import { PlansTable } from './plans-table';

/** Aba \"Planos e contas\": busca por nome, a lista de planos no padrão das demais telas e o botão de novo plano. */
export async function PlansTab({
    searchParams,
}: {
    searchParams: Record<string, string | string[] | undefined>;
}) {
    const { search, params } = parseListQuery(searchParams);

    const plans = await apiFetch(`/billing-plans?${params}`, planPageSchema);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <FilterForm className="flex flex-wrap items-end gap-3">
                    {/* Preserva a aba ativa ao submeter o formulário */}
                    <input type="hidden" name="aba" value="planos" />
                    <SearchFilterField
                        defaultValue={search ?? undefined}
                        placeholder="Nome do plano"
                    />
                    <FilterButton />
                </FilterForm>
                <NewPlanDialog />
            </div>
            {plans.items.length === 0 ? (
                <EmptyState title="Nenhum plano encontrado" />
            ) : (
                <PlansTable page={plans} />
            )}
        </div>
    );
}
