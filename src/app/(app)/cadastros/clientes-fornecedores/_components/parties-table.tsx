'use client';

import { ListPill, PagedList } from '@/lib/_components/paged-list';
import { formatDocument } from '@/lib/_utils/document';
import type { Page } from '@/lib/_utils/pagination';
import { PARTY_KIND_LABELS, type Party } from '@/lib/api/schemas/party';
import { Users } from 'lucide-react';
import { PartyDialog } from './party-dialog';

type PartiesTableProps = { page: Page<Party>; presets: { value: string; label: string }[] };

/** Lista paginada de clientes e fornecedores; cada linha abre o modal de edição. */
export function PartiesTable({ page, presets }: PartiesTableProps) {
    return (
        <PagedList
            page={page}
            pageSizeLabel="Cadastros por página:"
            icon={() => <Users className="size-4" aria-hidden="true" />}
            title={party => party.name}
            subtitle={party => (
                <>
                    {PARTY_KIND_LABELS[party.kind]} · {formatDocument(party.document)}
                    {party.defaultPresetName && <ListPill>{party.defaultPresetName}</ListPill>}
                </>
            )}
            trailing={party => <ListPill>{party.isActive ? 'Ativo' : 'Inativo'}</ListPill>}
            dialog={(party, onClose) => (
                <PartyDialog party={party} presets={presets} onClose={onClose} />
            )}
        />
    );
}
