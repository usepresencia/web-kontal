import { getPartyFormOptionsAction } from '@/actions/parties';
import { DropdownSelect } from '@/lib/_components/dropdown-select';
import { EmptyState } from '@/lib/_components/empty-state';
import { FilterButton } from '@/lib/_components/filter-button';
import { FILTER_PILL_CLASS, FilterField } from '@/lib/_components/filter-field';
import { FilterForm } from '@/lib/_components/filter-form';
import { ActiveStatusFilterField, SearchFilterField } from '@/lib/_components/list-filters';
import { parsePageParams } from '@/lib/_utils/pagination';
import { apiFetch } from '@/lib/api/client';
import {
    PARTY_KIND_LABELS,
    PARTY_KINDS,
    partyNoun,
    partyPageSchema,
} from '@/lib/api/schemas/party';
import { NewPartyDropdown } from './_components/new-party-dropdown';
import { PartiesTable } from './_components/parties-table';

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function PartiesPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const query = await searchParams;
    const { page, pageSize } = parsePageParams(query);
    const kind = PARTY_KINDS.find(item => item === first(query.kind));
    const status =
        first(query.isActive) === 'true' || first(query.isActive) === 'false'
            ? first(query.isActive)
            : undefined;
    const search = first(query.search)?.trim().slice(0, 100) || undefined;

    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (kind) params.set('kind', kind);
    if (status) params.set('isActive', status);
    if (search) params.set('search', search);

    const [parties, presets] = await Promise.all([
        apiFetch(`/parties?${params}`, partyPageSchema),
        getPartyFormOptionsAction(),
    ]);

    return (
        <div className="space-y-6">
            <header className="flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold">Clientes e fornecedores</h1>
                    <p className="text-muted-foreground text-sm">
                        Gerencie quem compra de você e de quem você compra
                    </p>
                </div>
                <NewPartyDropdown presets={presets} />
            </header>

            <FilterForm className="flex flex-wrap items-end gap-3">
                <SearchFilterField
                    defaultValue={search ?? undefined}
                    placeholder="Nome, CPF ou CNPJ"
                />
                <FilterField label="Tipo">
                    <DropdownSelect
                        name="kind"
                        defaultValue={kind ?? ''}
                        className={`${FILTER_PILL_CLASS} w-52`}
                        options={[
                            { value: '', label: 'Todos' },
                            ...PARTY_KINDS.map(item => ({
                                value: item,
                                label: PARTY_KIND_LABELS[item],
                            })),
                        ]}
                    />
                </FilterField>
                <ActiveStatusFilterField defaultValue={status} />
                <FilterButton />
            </FilterForm>

            {parties.items.length === 0 ? (
                <EmptyState
                    title={`Nenhum ${kind ? partyNoun(kind) : 'cliente ou fornecedor'} encontrado`}
                    description="Cadastre quem se relaciona com a empresa para lançar títulos."
                />
            ) : (
                <PartiesTable page={parties} presets={presets} />
            )}
        </div>
    );
}
