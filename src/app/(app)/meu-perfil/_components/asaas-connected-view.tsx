'use client';

import { AsaasMethodCheckboxes } from '@/lib/_components/asaas-method-checkboxes';
import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillCombobox } from '@/lib/_components/pill-combobox';
import { SwitchField } from '@/lib/_components/switch-field';
import { Button } from '@/lib/_components/ui/button';
import type { AsaasIntegration, AsaasMethod } from '@/lib/api/schemas/asaas';
import { RefreshCw, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';

type Option = { value: string; label: string };

const STATUS_LABEL = {
    CONNECTED: 'Conectado',
    ERROR: 'Com problema',
    DISCONNECTED: 'Desconectado',
};

const WEBHOOK_LABEL = { OK: 'Webhook ativo', MANUAL: 'Webhook manual', ERROR: 'Webhook com erro' };

const sameList = (a: string[], b: string[]) =>
    a.length === b.length && a.every(item => b.includes(item));

/** Integração conectada: estado, webhook e ajustes dos meios e da conta de destino. */
export function ConnectedView({
    integration,
    webhook,
    accounts,
    feeAccounts,
    busy,
    onTest,
    onReconnect,
    onSave,
    onRemove,
}: {
    integration: AsaasIntegration;
    webhook: AsaasIntegration['webhook'];
    accounts: Option[];
    feeAccounts: Option[];
    busy: boolean;
    onTest: () => void;
    onReconnect: () => void;
    onSave: (patch: {
        methods?: AsaasMethod[];
        chargeByDefault?: boolean;
        cashAccountId?: string;
        feeAccountId?: string | null;
    }) => void;
    onRemove: () => void;
}) {
    const [methods, setMethods] = useState(integration.methods);
    const [chargeByDefault, setChargeByDefault] = useState(integration.chargeByDefault);
    const [cashAccountId, setCashAccountId] = useState(integration.cashAccountId);
    const [feeAccountId, setFeeAccountId] = useState(integration.feeAccountId ?? '');
    const feeChanged = feeAccountId !== (integration.feeAccountId ?? '');
    const changed =
        !sameList(methods, integration.methods) ||
        chargeByDefault !== integration.chargeByDefault ||
        cashAccountId !== integration.cashAccountId ||
        feeChanged;
    return (
        <div className="space-y-5">
            <div className="bg-background space-y-1 rounded-2xl p-4 text-sm">
                <p className="font-semibold">
                    {STATUS_LABEL[integration.status]} ·{' '}
                    {integration.environment === 'SANDBOX' ? 'Sandbox' : 'Produção'}
                </p>
                <p className="text-muted-foreground">
                    Chave terminada em {integration.apiKeyLast4} ·{' '}
                    {WEBHOOK_LABEL[integration.webhookStatus]}
                </p>
                {webhook && (
                    <div className="mt-3 space-y-2">
                        <p className="text-muted-foreground">
                            Cadastre este webhook no painel do Asaas (Integrações &gt; Webhooks) com
                            o token abaixo:
                        </p>
                        <p className="font-mono text-xs break-all">{webhook.url}</p>
                        <p className="font-mono text-xs break-all">{webhook.token}</p>
                    </div>
                )}
            </div>
            <fieldset className="space-y-2">
                <legend className="text-muted-foreground mb-1 text-xs font-medium uppercase">
                    Meios aceitos
                </legend>
                <AsaasMethodCheckboxes value={methods} onChange={setMethods} disabled={busy} />
            </fieldset>
            <PillCombobox
                label="Conta do Asaas no plano de contas"
                ariaLabel="Conta do Asaas"
                name="cashAccountId"
                value={cashAccountId}
                onChange={setCashAccountId}
                options={accounts}
                className={FILTER_PILL_CLASS}
                disabled={busy}
            />
            <div className="space-y-1">
                <PillCombobox
                    label="Conta de tarifas do banco"
                    ariaLabel="Conta de tarifas do banco"
                    name="feeAccountId"
                    value={feeAccountId}
                    onChange={setFeeAccountId}
                    options={feeAccounts}
                    allowEmpty
                    emptyLabel="Nenhuma"
                    placeholder="Nenhuma"
                    className={FILTER_PILL_CLASS}
                    disabled={busy}
                />
                <p className="text-muted-foreground text-xs">
                    Com a conta configurada, o Kontal lança sozinho as tarifas do Asaas (despesa na
                    conta escolhida, saída do caixa) e reprocessa as que ficaram paradas.
                </p>
            </div>
            <div className="flex items-center gap-3 text-sm font-medium">
                <SwitchField
                    checked={chargeByDefault}
                    onChange={setChargeByDefault}
                    label="Gerar cobrança por padrão"
                    disabled={busy}
                />
                Gerar cobrança por padrão nas contas a receber
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <Button
                    type="button"
                    variant="save"
                    size="action"
                    disabled={!changed || busy || methods.length === 0}
                    onClick={() =>
                        onSave({
                            ...(sameList(methods, integration.methods) ? {} : { methods }),
                            ...(chargeByDefault === integration.chargeByDefault
                                ? {}
                                : { chargeByDefault }),
                            ...(cashAccountId === integration.cashAccountId
                                ? {}
                                : { cashAccountId }),
                            ...(feeChanged ? { feeAccountId: feeAccountId || null } : {}),
                        })
                    }
                >
                    <Save className="text-accent size-4" aria-hidden="true" />
                    Salvar alterações
                </Button>
                <Button
                    type="button"
                    variant="cancel"
                    size="action"
                    disabled={busy}
                    onClick={onTest}
                >
                    <RefreshCw className="size-4" aria-hidden="true" />
                    Testar conexão
                </Button>
                <Button
                    type="button"
                    variant="cancel"
                    size="action"
                    disabled={busy}
                    onClick={onReconnect}
                >
                    Reconectar webhook
                </Button>
                <Button
                    type="button"
                    variant="cancel"
                    size="action"
                    disabled={busy}
                    onClick={onRemove}
                >
                    <Trash2 className="size-4" aria-hidden="true" />
                    Remover integração
                </Button>
            </div>
        </div>
    );
}
