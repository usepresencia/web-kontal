'use client';

import { AsaasMethodCheckboxes } from '@/lib/_components/asaas-method-checkboxes';
import { DropdownSelect } from '@/lib/_components/dropdown-select';
import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillCombobox } from '@/lib/_components/pill-combobox';
import { PillInput } from '@/lib/_components/pill-fields';
import { SwitchField } from '@/lib/_components/switch-field';
import { Button } from '@/lib/_components/ui/button';
import type { AsaasMethod } from '@/lib/api/schemas/asaas';
import { Link2, Plug, ReceiptText } from 'lucide-react';
import { useState } from 'react';

type Option = { value: string; label: string };

const ENVIRONMENTS = [
    { value: 'SANDBOX', label: 'Sandbox (testes)' },
    { value: 'PRODUCTION', label: 'Produção' },
];

/** Formulário de conexão: chave, ambiente, meios aceitos e conta de destino. */
export function ConnectForm({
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
