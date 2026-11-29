'use client';

import { PagedList } from '@/lib/_components/paged-list';
import type { Page } from '@/lib/_utils/pagination';
import type { Company } from '@/lib/api/schemas/company';
import { Building2 } from 'lucide-react';
import { CompanyDialog } from './company-dialog';

/** Lista paginada de empresas; cada linha abre o modal de detalhes. */
export function CompaniesTable({ page }: { page: Page<Company> }) {
    return (
        <PagedList
            page={page}
            pageSizeLabel="Empresas por página:"
            icon={company =>
                company.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={company.logoUrl} alt="" className="size-full object-cover" />
                ) : (
                    <Building2 className="size-4" aria-hidden="true" />
                )
            }
            title={company => company.name}
            subtitle={company => (
                <span className="truncate">
                    {company.cnpj} · {company.address.city}/{company.address.state}
                </span>
            )}
            dialog={(company, onClose) => <CompanyDialog company={company} onClose={onClose} />}
        />
    );
}
