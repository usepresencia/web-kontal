'use client';

import type { AsaasIntegration, PendingSettlement, PresetReadiness } from '@/lib/api/schemas/asaas';
import Image from 'next/image';
import { useState } from 'react';
import { AsaasPanel } from './asaas-panel';
import { IntegrationCard } from './integration-card';

const STATUS_LABEL = {
    CONNECTED: 'Conectado',
    ERROR: 'Com problema',
    DISCONNECTED: 'Desconectado',
};

/** Logo oficial do Asaas (ícone do aplicativo), servido como arquivo local. */
function AsaasLogo() {
    return (
        <Image
            src="/integrations/asaas.png"
            alt="Asaas"
            width={44}
            height={44}
            unoptimized
            className="size-full object-cover"
        />
    );
}

/** Card do Asaas na aba Integrações: abre sozinho quando há algo que precisa de atenção. */
export function AsaasIntegrationCard({
    integration,
    accounts,
    feeAccounts,
    readiness,
    pending,
}: {
    integration: AsaasIntegration | null;
    accounts: { value: string; label: string }[];
    feeAccounts: { value: string; label: string }[];
    readiness: PresetReadiness[];
    pending: PendingSettlement[];
}) {
    const [expanded, setExpanded] = useState(pending.length > 0 || readiness.length > 0);
    const status = integration
        ? `${STATUS_LABEL[integration.status]} · ${integration.environment === 'SANDBOX' ? 'Sandbox' : 'Produção'}`
        : 'Não conectado';
    return (
        <IntegrationCard
            logo={<AsaasLogo />}
            name="Asaas"
            description="Cobranças por PIX, boleto e cartão, com baixa automática"
            status={status}
            badge={
                <>
                    {integration?.simulated && (
                        <span className="bg-card text-muted-foreground rounded-full px-3 py-1 text-xs font-medium shadow-sm">
                            Simulação
                        </span>
                    )}
                    {pending.length > 0 && (
                        <span className="bg-accent/20 text-foreground rounded-full px-3 py-1 text-xs font-semibold">
                            {pending.length === 1 ? '1 pendência' : `${pending.length} pendências`}
                        </span>
                    )}
                </>
            }
            expanded={expanded}
            onToggle={() => setExpanded(value => !value)}
        >
            <AsaasPanel
                integration={integration}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={readiness}
                pending={pending}
            />
        </IntegrationCard>
    );
}
