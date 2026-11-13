'use client';

import { AsaasMethodCheckboxes } from '@/lib/_components/asaas-method-checkboxes';
import { SwitchField } from '@/lib/_components/switch-field';
import type { AsaasMethod } from '@/lib/api/schemas/asaas';

/** Bloco "Cobrança" do título a receber: gera o link de pagamento no Asaas e envia ao cliente. */
export function ChargeBlock({
    allowed,
    enabled,
    methods,
    onEnabledChange,
    onMethodsChange,
}: {
    allowed: AsaasMethod[];
    enabled: boolean;
    methods: AsaasMethod[];
    onEnabledChange: (enabled: boolean) => void;
    onMethodsChange: (methods: AsaasMethod[]) => void;
}) {
    return (
        <div className="bg-background space-y-3 rounded-2xl p-4">
            <div className="flex items-center gap-3 text-sm font-medium">
                <SwitchField checked={enabled} onChange={onEnabledChange} label="Gerar cobrança" />
                Gerar cobrança
            </div>
            <p className="text-muted-foreground text-xs">
                O cliente recebe um link para pagar por{' '}
                {allowed.length > 1 ? 'um dos meios' : 'este meio'} e o pagamento dá baixa sozinho.
            </p>
            {enabled && allowed.length > 1 && (
                <AsaasMethodCheckboxes
                    value={methods}
                    onChange={onMethodsChange}
                    allowed={allowed}
                />
            )}
            <input type="hidden" name="chargeEnabled" value={String(enabled)} />
            {enabled && <input type="hidden" name="chargeMethods" value={methods.join(',')} />}
        </div>
    );
}
