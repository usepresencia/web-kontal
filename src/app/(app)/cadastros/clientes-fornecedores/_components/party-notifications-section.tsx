'use client';

import {
    loadPartyConsentAction,
    requestWhatsAppConsentAction,
    savePartyConsentAction,
} from '@/actions/party-consent';
import { Button } from '@/lib/_components/ui/button';
import { notify } from '@/lib/_utils/notify';
import type { PartyConsent } from '@/lib/api/schemas/party-consent';
import { useCallback, useEffect, useState } from 'react';
import { emailConsentLabel, whatsappConsentLabel } from '../_utils/consent-labels';

const WAITING_FOR_REQUEST = new Set(['UNKNOWN', 'PENDING']);

/** Seção Notificações do cadastro: o dono corrige o consentimento de e-mail e de WhatsApp do cliente. */
export function PartyNotificationsSection({ partyId }: { partyId: string }) {
    const [consent, setConsent] = useState<PartyConsent | null>(null);
    const [busy, setBusy] = useState(false);
    const [confirm, setConfirm] = useState<{
        message: string;
        email: boolean;
        whatsapp: boolean;
    } | null>(null);

    const load = useCallback(async () => {
        try {
            setConsent(await loadPartyConsentAction(partyId));
        } catch {
            notify('error', 'Não foi possível carregar as notificações.');
        }
    }, [partyId]);

    useEffect(() => {
        void load();
    }, [load]);

    if (!consent) return <p className="text-muted-foreground text-sm">Carregando notificações…</p>;

    const emailOn = consent.email.status !== 'OPTED_OUT';
    const whatsappOn = consent.whatsapp.status === 'ACCEPTED';

    const save = async (email: boolean, whatsapp: boolean, confirmOverride = false) => {
        setBusy(true);
        const result = await savePartyConsentAction(partyId, {
            email,
            whatsapp,
            ...(confirmOverride ? { confirmOverride: true } : {}),
        });
        setBusy(false);
        if (result.ok) {
            setConfirm(null);
            await load();
        } else if (result.needsConfirmation)
            setConfirm({ message: result.message, email, whatsapp });
        else notify('error', result.message);
    };

    const resend = async () => {
        setBusy(true);
        const result = await requestWhatsAppConsentAction(partyId);
        setBusy(false);
        if (result.ok) {
            notify('success', 'Pedido de consentimento enviado.');
            await load();
        } else notify('error', result.message);
    };

    return (
        <fieldset className="space-y-3">
            <legend className="text-muted-foreground mb-1 text-xs font-medium uppercase">
                Notificações
            </legend>
            {[
                {
                    id: 'email',
                    label: 'E-mail',
                    on: emailOn,
                    text: emailConsentLabel(consent.email),
                },
                {
                    id: 'whatsapp',
                    label: 'WhatsApp',
                    on: whatsappOn,
                    text: whatsappConsentLabel(consent.whatsapp),
                },
            ].map(channel => (
                <div
                    key={channel.id}
                    className="bg-background flex items-center gap-3 rounded-2xl px-4 py-3"
                >
                    <input
                        id={`consent-${channel.id}`}
                        type="checkbox"
                        checked={channel.on}
                        disabled={busy}
                        aria-label={channel.label}
                        onChange={event =>
                            void save(
                                channel.id === 'email' ? event.target.checked : emailOn,
                                channel.id === 'whatsapp' ? event.target.checked : whatsappOn,
                            )
                        }
                        className="accent-primary focus-visible:ring-ring size-4 rounded focus-visible:ring-2"
                    />
                    <div className="min-w-0 flex-1">
                        <label
                            htmlFor={`consent-${channel.id}`}
                            className="block text-sm font-semibold"
                        >
                            {channel.label}
                        </label>
                        <span className="text-muted-foreground block truncate text-xs">
                            {channel.text}
                        </span>
                    </div>
                    {channel.id === 'whatsapp' &&
                        WAITING_FOR_REQUEST.has(consent.whatsapp.status) && (
                            <Button
                                type="button"
                                variant="cancel"
                                size="action"
                                disabled={busy}
                                onClick={() => void resend()}
                            >
                                Reenviar pedido
                            </Button>
                        )}
                </div>
            ))}
            {confirm && (
                <div role="alert" className="bg-background space-y-3 rounded-2xl p-4">
                    <p className="text-sm">{confirm.message}</p>
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="cancel"
                            size="action"
                            onClick={() => setConfirm(null)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            size="action"
                            disabled={busy}
                            onClick={() => void save(confirm.email, confirm.whatsapp, true)}
                        >
                            Reativar
                        </Button>
                    </div>
                </div>
            )}
        </fieldset>
    );
}
