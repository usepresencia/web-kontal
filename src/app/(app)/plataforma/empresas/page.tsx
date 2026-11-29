import { EmptyState } from '@/lib/_components/empty-state';
import { FilterButton } from '@/lib/_components/filter-button';
import { FilterForm } from '@/lib/_components/filter-form';
import { ActiveStatusFilterField, SearchFilterField } from '@/lib/_components/list-filters';
import { parsePageParams } from '@/lib/_utils/pagination';
import { apiFetch } from '@/lib/api/client';
import { companyPageSchema } from '@/lib/api/schemas/company';
import { requirePlatformAdmin } from '@/lib/auth/session';
import { CompaniesTable } from './_components/companies-table';
import { NewCompanyDialog } from './_components/new-company-dialog';

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function PlatformCompaniesPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    await requirePlatformAdmin();
    const query = await searchParams;
    const { page, pageSize } = parsePageParams(query);
    const search = first(query.search)?.trim().slice(0, 100) || undefined;
    const status =
        first(query.isActive) === 'true' || first(query.isActive) === 'false'
            ? first(query.isActive)
            : undefined;

    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (search) params.set('search', search);
    if (status) params.set('isActive', status);

    const companies = await apiFetch(`/companies?${params}`, companyPageSchema, { tenant: false });

    return (
        <div className="space-y-6">
            <header className="flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold">Empresas da plataforma</h1>
                    <p className="text-muted-foreground text-sm">
                        Gerencie todas as empresas da plataforma
                    </p>
                </div>
                <NewCompanyDialog />
            </header>

            <FilterForm className="flex flex-wrap items-end gap-3">
                <SearchFilterField defaultValue={search ?? undefined} placeholder="Nome ou CNPJ" />
                <ActiveStatusFilterField defaultValue={status} />
                <FilterButton />
            </FilterForm>

            {companies.items.length === 0 ? (
                <EmptyState title="Nenhuma empresa cadastrada" />
            ) : (
                <CompaniesTable page={companies} />
            )}
        </div>
    );
}
