'use client';
import { saveNotificationPreferencesAction } from '@/actions/notifications';
import { FormActions } from '@/lib/_components/form-actions';
import { Button } from '@/lib/_components/ui/button';
import { useActionToast } from '@/lib/_hooks/use-action-toast';
import { INITIAL_FORM_STATE } from '@/lib/_utils/form';
import type { NotificationPreference } from '@/lib/api/schemas/notification';
import { Save, Settings2 } from 'lucide-react';
import { useActionState, useState } from 'react';
const LABELS = {
    INFO: 'Atualizações do sistema',
    INVITATION_RECEIVED: 'Convites recebidos',
    INVITATION_ACCEPTED: 'Convites aceitos',
    PAYABLE_DUE: 'Conta a pagar vencendo',
    PAYABLE_OVERDUE: 'Conta a pagar atrasada',
    PAYABLE_CREATED: 'Nova conta a pagar criada',
    PAYABLE_PAID: 'Pagamento realizado',
};
const CHANNELS = [
    ['inApp', 'No sistema'],
    ['email', 'E-mail'],
    ['whatsapp', 'WhatsApp'],
] as const;
export function NotificationPreferences({
    preferences,
    phone,
}: {
    preferences: NotificationPreference[];
    phone: string | null;
}) {
    const [values, setValues] = useState(preferences);
    const [state, action, pending] = useActionState(
        saveNotificationPreferencesAction,
        INITIAL_FORM_STATE,
    );
    useActionToast(state);
    return (
        <section
            aria-label="Preferências de notificação"
            className="bg-card min-w-0 rounded-2xl p-5 shadow-sm"
        >
            <div className="flex items-center gap-3">
                <span className="bg-background/80 flex size-11 shrink-0 items-center justify-center rounded-2xl">
                    <Settings2 className="size-5" aria-hidden="true" />
                </span>
                <h2 className="font-display min-w-0 flex-1 text-lg font-semibold">
                    Preferências de notificação
                </h2>
            </div>
            <p className="text-muted-foreground mt-5 text-sm">
                Escolha o que deseja receber. Estas preferências valem para sua conta em todas as
                empresas.
            </p>
            <form action={action} className="mt-2">
                <fieldset disabled={pending} className="space-y-5">
                    <input type="hidden" name="preferences" value={JSON.stringify(values)} />
                    <div className="divide-border/60 divide-y">
                        {values.map((value, index) => (
                            <div
                                key={value.type}
                                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <span className="text-sm font-medium">{LABELS[value.type]}</span>
                                <div className="flex flex-wrap gap-x-3 gap-y-2">
                                    {CHANNELS.map(([channel, label]) => {
                                        const invitationWhatsapp =
                                            value.type === 'INVITATION_RECEIVED' &&
                                            channel === 'whatsapp';
                                        if (invitationWhatsapp) return null;
                                        return (
                                            <label
                                                key={channel}
                                                className="flex items-center gap-2 text-sm"
                                            >
                                                <input
                                                    type="checkbox"
                                                    className="accent-primary size-4"
                                                    aria-label={`${LABELS[value.type]} por ${label}`}
                                                    checked={value[channel]}
                                                    disabled={channel === 'whatsapp' && !phone}
                                                    onChange={event =>
                                                        setValues(current =>
                                                            current.map((row, i) =>
                                                                i === index
                                                                    ? {
                                                                          ...row,
                                                                          [channel]:
                                                                              event.target.checked,
                                                                      }
                                                                    : row,
                                                            ),
                                                        )
                                                    }
                                                />
                                                {label}
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                    <FormActions>
                        <Button
                            type="button"
                            variant="cancel"
                            size="action"
                            onClick={() => setValues(preferences)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            variant="save"
                            size="action"
                            disabled={pending}
                            aria-label="Salvar preferências"
                        >
                            <Save className="text-accent size-4" aria-hidden="true" />
                            {pending ? 'Salvando…' : 'Salvar'}
                        </Button>
                    </FormActions>
                </fieldset>
            </form>
        </section>
    );
}
