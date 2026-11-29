'use client';

import { inviteUserAction, type InvitationFormState } from '@/actions/invitations';
import { PillMultiSelect } from '@/app/(app)/meu-perfil/_components/pill-multi-select';
import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillInput, PillSelect } from '@/lib/_components/pill-fields';
import { Button } from '@/lib/_components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/lib/_components/ui/dialog';
import { useActionToast } from '@/lib/_hooks/use-action-toast';
import { maskPhone } from '@/lib/_utils/document';
import { INITIAL_FORM_STATE } from '@/lib/_utils/form';
import { MEMBERSHIP_ROLE_OPTIONS } from '@/lib/api/schemas/tenant';
import { UserRoundPlus } from 'lucide-react';
import { useActionState, useCallback, useEffect, useState } from 'react';
import { InvitationTemplateStatus } from './invitation-template-status';

function InviteUserForm({
    onSaved,
    onPendingChange,
}: {
    onSaved: () => void;
    onPendingChange: (pending: boolean) => void;
}) {
    const [role, setRole] = useState('OPERATIONAL');
    const [channels, setChannels] = useState<string[]>(['EMAIL']);
    const [phone, setPhone] = useState('');
    const [templateReady, setTemplateReady] = useState<boolean | null>(null);
    const whatsapp = channels.includes('WHATSAPP');
    const [state, action, pending] = useActionState<InvitationFormState, FormData>(
        inviteUserAction,
        INITIAL_FORM_STATE,
    );
    useActionToast(state);
    useEffect(() => onPendingChange(pending), [pending, onPendingChange]);
    useEffect(() => {
        if (state.ok || state.invitationSaved) onSaved();
    }, [state, onSaved]);
    return (
        <form action={action} className="space-y-4">
            <fieldset disabled={pending} className="space-y-4">
                <PillInput
                    id="invite-name"
                    name="name"
                    label="Nome"
                    autoComplete="name"
                    maxLength={100}
                    className={FILTER_PILL_CLASS}
                />
                <PillInput
                    id="invite-email"
                    name="email"
                    label="E-mail"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={255}
                    className={FILTER_PILL_CLASS}
                />
                <PillSelect
                    name="role"
                    label="Função"
                    value={role}
                    onChange={setRole}
                    options={MEMBERSHIP_ROLE_OPTIONS}
                    className={FILTER_PILL_CLASS}
                />
                <PillMultiSelect
                    name="deliveryChannels"
                    label="Enviar convite por"
                    values={channels}
                    onChange={setChannels}
                    options={[
                        { value: 'EMAIL', label: 'E-mail' },
                        { value: 'WHATSAPP', label: 'WhatsApp' },
                    ]}
                    placeholder="Escolha ao menos um método"
                    className={FILTER_PILL_CLASS}
                />
                <div>
                    <PillInput
                        id="invite-phone"
                        name="phone"
                        label="WhatsApp do convidado"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="(00) 00000-0000"
                        maxLength={15}
                        required
                        aria-describedby="invite-phone-hint"
                        value={phone}
                        onChange={event => setPhone(maskPhone(event.target.value))}
                        errors={state.fieldErrors?.phone}
                        className={FILTER_PILL_CLASS}
                    />
                    <p id="invite-phone-hint" className="text-muted-foreground mt-1 pl-4 text-xs">
                        Quando aceitar, o convidado recebe neste número o pedido para receber avisos
                        por WhatsApp.
                    </p>
                </div>
                {whatsapp && <InvitationTemplateStatus onReady={setTemplateReady} />}
                {state.message && !state.ok && (
                    <p role="alert" className="text-destructive text-sm">
                        {state.message}
                    </p>
                )}
                {state.fieldErrors && (
                    <p role="alert" className="text-destructive text-sm">
                        {Object.values(state.fieldErrors).flat().join(' ')}
                    </p>
                )}
                <p className="text-muted-foreground text-xs">
                    O convite expira em sete dias. O acesso será liberado após o aceite.
                </p>
                <DialogFooter className="flex-wrap gap-2">
                    <DialogClose asChild>
                        <Button type="button" variant="cancel" size="action">
                            Cancelar
                        </Button>
                    </DialogClose>
                    <Button
                        type="submit"
                        variant="save"
                        size="action"
                        disabled={
                            pending ||
                            channels.length === 0 ||
                            (whatsapp && templateReady === false)
                        }
                    >
                        <UserRoundPlus className="text-accent size-4" aria-hidden="true" />
                        {pending ? 'Enviando…' : 'Enviar convite'}
                    </Button>
                </DialogFooter>
            </fieldset>
        </form>
    );
}
/** Botão e modal para convidar um usuário, com os métodos de envio e o template de WhatsApp validado. */
export function InviteUserDialog() {
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const saved = useCallback(() => {
        setPending(false);
        setOpen(false);
    }, []);
    return (
        <Dialog
            open={open}
            onOpenChange={next => {
                if (pending) return;
                setOpen(next);
            }}
        >
            <DialogTrigger asChild>
                <Button type="button" variant="save" size="action" className="w-full sm:w-auto">
                    <UserRoundPlus className="text-accent size-4" aria-hidden="true" />
                    Convidar usuário
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-3xl">
                <DialogHeader>
                    <DialogTitle>Convidar usuário</DialogTitle>
                    <DialogDescription>
                        Convide uma pessoa para acessar esta empresa.
                    </DialogDescription>
                </DialogHeader>
                {open && <InviteUserForm onSaved={saved} onPendingChange={setPending} />}
            </DialogContent>
        </Dialog>
    );
}
