'use client';

import type { TitleFormOptions } from '@/actions/titles';
import { EmptyState } from '@/lib/_components/empty-state';
import { Button } from '@/lib/_components/ui/button';
import Link from 'next/link';
import type { ReactNode } from 'react';

/** Mostra o carregamento ou o estado vazio da falta de cadastros; com tudo pronto, renderiza o formulário. */
export function TitleFormGate({
    options,
    type,
    presetsDescription,
    children,
}: {
    options: TitleFormOptions | null;
    type: 'INCOME' | 'EXPENSE';
    presetsDescription: string;
    children: (options: TitleFormOptions) => ReactNode;
}) {
    if (options === null)
        return <p className="text-muted-foreground py-8 text-center text-sm">Carregando…</p>;
    if (options.parties.length === 0)
        return (
            <EmptyState
                title={
                    type === 'EXPENSE'
                        ? 'Nenhum fornecedor cadastrado'
                        : 'Nenhum cliente cadastrado'
                }
                description="Cadastre o cliente ou fornecedor, com o histórico padrão, antes de criar títulos."
                action={
                    <Button asChild variant="outline">
                        <Link href="/cadastros/clientes-fornecedores">Novo cliente/fornecedor</Link>
                    </Button>
                }
            />
        );
    if (options.presets.length === 0)
        return (
            <EmptyState
                title="Nenhum histórico padrão ativo"
                description={presetsDescription}
                action={
                    <Button asChild variant="outline">
                        <Link href="/cadastros/plano-de-contas?aba=presets">
                            Novo histórico padrão
                        </Link>
                    </Button>
                }
            />
        );
    return children(options);
}
