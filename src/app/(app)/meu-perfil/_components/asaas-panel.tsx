'use client';

import {
    connectAsaasAction,
    disconnectAsaasAction,
    reconnectAsaasWebhookAction,
    testAsaasAction,
    updateAsaasAction,
    type AsaasActionResult,
} from '@/actions/asaas';
import { AsaasMethodCheckboxes } from '@/lib/_components/asaas-method-checkboxes';
import { DropdownSelect } from '@/lib/_components/dropdown-select';
import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillCombobox } from '@/lib/_components/pill-combobox';
import { PillInput } from '@/lib/_components/pill-fields';
import { SwitchField } from '@/lib/_components/switch-field';
import { Button } from '@/lib/_components/ui/button';
import { ConfirmationDialog } from '@/lib/_components/ui/confirmation-dialog';
import { PENDING_REASON_LABELS, ROLE_LABELS } from '@/lib/_utils/asaas-labels';
import { notify } from '@/lib/_utils/notify';
import type {
    AsaasIntegration,
    AsaasMethod,
    PendingSettlement,
    PresetReadiness,
} from '@/lib/api/schemas/asaas';
import { FlaskConical, Link2, Plug, ReceiptText, RefreshCw, Save, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

type Option = { value: string; label: string };

const ENVIRONMENTS = [
    { value: 'SANDBOX', label: 'Sandbox (testes)' },
    { value: 'PRODUCTION', label: 'Produção' },
];
const STATUS_LABEL = {
    CONNECTED: 'Conectado',
    ERROR: 'Com problema',
    DISCONNECTED: 'Desconectado',
};
const WEBHOOK_LABEL = { OK: 'Webhook ativo', MANUAL: 'Webhook manual', ERROR: 'Webhook com erro' };
const sameList = (a: string[], b: string[]) =>
    a.length === b.length && a.every(item => b.includes(item));

/** Integração com o Asaas: chave da própria empresa, meios aceitos, conta de destino e pendências. */
export function AsaasPanel({
    integration,
    accounts,
    readiness,
    pending,
}: {
    integration: AsaasIntegration | null;
    accounts: Option[];
    readiness: PresetReadiness[];
    pending: PendingSettlement[];
}) {
    const [current, setCurrent] = useState(integration);
    useEffect(() => setCurrent(integration), [integration]);
    /** URL e token do webhook manual: só vêm na resposta de conectar e não voltam do servidor. */
    const [webhook, setWebhook] = useState<AsaasIntegration['webhook']>(undefined);
    const received = (data: AsaasIntegration) => {
        setCurrent(data);
        setWebhook(data.webhook);
    };
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [confirmRemove, setConfirmRemove] = useState(false);

    const run = async <T,>(
        work: () => Promise<AsaasActionResult<T>>,
        done: (data: T) => void,
    ): Promise<void> => {
        setBusy(true);
        setError(null);
        let result: AsaasActionResult<T>;
        try {
            result = await work();
        } catch {
            setError('Não foi possível concluir. Tente novamente.');
            return;
        } finally {
            setBusy(false);
        }
        if (result.ok) done('data' in result ? (result.data as T) : (undefined as T));
        else setError(result.message);
    };

    return (
        <div className="space-y-5">
            {(current?.simulated ?? false) && (
                <p className="bg-background/60 text-muted-foreground flex items-center gap-2 rounded-xl p-3 text-xs">
                    <FlaskConical className="size-4 shrink-0" aria-hidden="true" />
                    Simulação ativa: o Asaas é simulado e nenhuma cobrança real é criada.
                </p>
            )}
            {error && (
                <p role="alert" className="text-destructive text-sm">
                    {error}
                </p>
            )}
            {current ? (
                <ConnectedView
                    key={current.id + current.apiKeyLast4}
                    integration={current}
                    accounts={accounts}
                    busy={busy}
                    webhook={webhook}
                    onTest={() => run(testAsaasAction, data => setCurrent(data))}
                    onReconnect={() => run(reconnectAsaasWebhookAction, received)}
                    onSave={patch =>
                        run(
                            () => updateAsaasAction(patch),
                            data => {
                                setCurrent(data);
                                notify('success', 'Integração atualizada.');
                            },
                        )
                    }
                    onRemove={() => setConfirmRemove(true)}
                />
            ) : (
                <ConnectForm
                    accounts={accounts}
                    busy={busy}
                    onConnect={input =>
                        run(
                            () => connectAsaasAction(input),
                            data => {
                                received(data);
                                notify('success', 'Asaas conectado.');
                            },
                        )
                    }
                />
            )}
            {current && readiness.length > 0 && (
                <div role="status" className="bg-background space-y-2 rounded-2xl p-4 text-sm">
                    <p className="font-semibold">Falta uma conta para lançar encargos</p>
                    {readiness.map(item => (
                        <p key={item.presetId} className="text-muted-foreground">
                            O histórico padrão <strong>{item.name}</strong> não tem a conta de{' '}
                            {item.missingRoles.map(role => ROLE_LABELS[role] ?? role).join(', ')}.
                            Pagamentos com juros ou multa ficam pendentes até você ligar uma conta.
                        </p>
                    ))}
                    <Link
                        href="/cadastros/plano-de-contas?aba=presets"
                        className="text-foreground underline underline-offset-4"
                    >
                        Históricos padrão
                    </Link>
                </div>
            )}
            {current && pending.length > 0 && (
                <section aria-label="Recebimentos aguardando correção" className="space-y-2">
                    <h3 className="font-display text-base font-semibold">
                        Recebimentos aguardando correção
                    </h3>
                    <ul className="space-y-2">
                        {pending.map(item => (
                            <li key={item.id} className="bg-background rounded-2xl p-4 text-sm">
                                <Link
                                    href={`/operacoes/titulos/${item.titleId}`}
                                    className="font-semibold underline-offset-4 hover:underline"
                                >
                                    {item.titleDescription} · R$ {item.amount}
                                </Link>
                                <p className="text-muted-foreground mt-1">
                                    {PENDING_REASON_LABELS[item.reason]}. {item.message}
                                </p>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            <ConfirmationDialog
                open={confirmRemove}
                onOpenChange={setConfirmRemove}
                title="Remover a integração com o Asaas?"
                description="As cobranças deixam de ser geradas e os pagamentos novos não darão baixa automática. Cobranças já criadas continuam no Asaas."
                confirmLabel="Remover"
                variant="destructive"
                onConfirm={async () => {
                    const result = await disconnectAsaasAction();
                    if (result.ok) {
                        setCurrent(null);
                        setWebhook(undefined);
                    } else setError(result.message);
                }}
            />
        </div>
    );
}

function ConnectForm({
    accounts,
    busy,
    onConnect,
}: {
    accounts: Option[];
    busy: boolean;
    onConnect: (input: {
        apiKey: string;
        environment: 'SANDBOX' | 'PRODUCTION';
        methods: AsaasMethod[];
        chargeByDefault: boolean;
        cashAccountId: string;
    }) => void;
}) {
    const [apiKey, setApiKey] = useState('');
    const [environment, setEnvironment] = useState<'SANDBOX' | 'PRODUCTION'>('SANDBOX');
    const [methods, setMethods] = useState<AsaasMethod[]>([]);
    const [chargeByDefault, setChargeByDefault] = useState(false);
    const [cashAccountId, setCashAccountId] = useState('');
    const ready = apiKey.trim().length >= 10 && methods.length > 0 && cashAccountId !== '';
    return (
        <div className="space-y-5">
            <div className="space-y-3">
                <p className="text-muted-foreground text-sm leading-relaxed">
                    Conecte a sua conta do Asaas para cobrar seus clientes por PIX, boleto ou
                    cartão. O dinheiro cai direto na sua conta e o Kontal dá a baixa sozinho.
                </p>
                <ul className="space-y-1.5 text-sm">
                    {[
                        { icon: Link2, text: 'Link de pagamento enviado ao cliente' },
                        { icon: ReceiptText, text: 'Baixa automática quando o cliente paga' },
                    ].map(({ icon: Icon, text }) => (
                        <li key={text} className="flex items-center gap-3">
                            <Icon className="size-4 shrink-0" aria-hidden="true" />
                            {text}
                        </li>
                    ))}
                </ul>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                    <PillInput
                        className={FILTER_PILL_CLASS}
                        id="asaas-key"
                        name="apiKey"
                        label="Chave de API"
                        type="password"
                        autoComplete="off"
                        value={apiKey}
                        onChange={event => setApiKey(event.target.value)}
                        maxLength={300}
                    />
                    <p className="text-muted-foreground mt-2 pl-4 text-xs">
                        Você encontra a chave no painel do Asaas, em Integrações. Ela fica guardada
                        com segurança e não aparece de novo.
                    </p>
                </div>
                <div className="min-w-0">
                    <span className="text-muted-foreground mb-1 block pl-4 text-xs font-medium">
                        Ambiente
                    </span>
                    <DropdownSelect
                        aria-label="Ambiente"
                        value={environment}
                        options={ENVIRONMENTS}
                        onChange={value => setEnvironment(value as 'SANDBOX' | 'PRODUCTION')}
                    />
                </div>
                <div className="sm:col-span-2">
                    <PillCombobox
                        label="Conta do Asaas no plano de contas"
                        ariaLabel="Conta do Asaas"
                        name="cashAccountId"
                        value={cashAccountId}
                        onChange={setCashAccountId}
                        options={accounts}
                        placeholder="Escolha a conta de caixa ou banco"
                        className={FILTER_PILL_CLASS}
                    />
                </div>
            </div>
            <fieldset className="space-y-2">
                <legend className="text-muted-foreground mb-1 text-xs font-medium uppercase">
                    Meios aceitos
                </legend>
                <AsaasMethodCheckboxes value={methods} onChange={setMethods} />
            </fieldset>
            <div className="flex items-center gap-3 text-sm font-medium">
                <SwitchField
                    checked={chargeByDefault}
                    onChange={setChargeByDefault}
                    label="Gerar cobrança por padrão"
                />
                Gerar cobrança por padrão nas contas a receber
            </div>
            <Button
                type="button"
                variant="save"
                size="action"
                disabled={!ready || busy}
                onClick={() =>
                    onConnect({
                        apiKey: apiKey.trim(),
                        environment,
                        methods,
                        chargeByDefault,
                        cashAccountId,
                    })
                }
            >
                <Plug className="text-accent size-4" aria-hidden="true" />
                Conectar Asaas
            </Button>
        </div>
    );
}

function ConnectedView({
    integration,
    webhook,
    accounts,
    busy,
    onTest,
    onReconnect,
    onSave,
    onRemove,
}: {
    integration: AsaasIntegration;
    webhook: AsaasIntegration['webhook'];
    accounts: Option[];
    busy: boolean;
    onTest: () => void;
    onReconnect: () => void;
    onSave: (patch: {
        methods?: AsaasMethod[];
        chargeByDefault?: boolean;
        cashAccountId?: string;
    }) => void;
    onRemove: () => void;
}) {
    const [methods, setMethods] = useState(integration.methods);
    const [chargeByDefault, setChargeByDefault] = useState(integration.chargeByDefault);
    const [cashAccountId, setCashAccountId] = useState(integration.cashAccountId);
    const changed =
        !sameList(methods, integration.methods) ||
        chargeByDefault !== integration.chargeByDefault ||
        cashAccountId !== integration.cashAccountId;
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
