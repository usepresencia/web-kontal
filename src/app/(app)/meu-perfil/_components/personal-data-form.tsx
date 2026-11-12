'use client';

import { updateProfileAction } from '@/actions/profile';
import { ConfirmSubmitButton } from '@/lib/_components/confirm-submit-button';
import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { FormActions } from '@/lib/_components/form-actions';
import { FormPendingOverlay } from '@/lib/_components/form-pending-overlay';
import { PillInput } from '@/lib/_components/pill-fields';
import { Button } from '@/lib/_components/ui/button';
import { useActionToast } from '@/lib/_hooks/use-action-toast';
import { cn } from '@/lib/_utils/cn';
import { maskPhone } from '@/lib/_utils/document';
import { INITIAL_FORM_STATE } from '@/lib/_utils/form';
import type { Me } from '@/lib/api/schemas/session';
import { Save } from 'lucide-react';
import { useActionState, useEffect, useState } from 'react';

export function PersonalDataForm({ user }: { user: Me }) {
    const [resetVersion, setResetVersion] = useState(0);
    return (
        <PersonalDataFormContent
            key={`${user.id}-${resetVersion}`}
            user={user}
            onReset={() => setResetVersion(version => version + 1)}
        />
    );
}

function PersonalDataFormContent({ user, onReset }: { user: Me; onReset: () => void }) {
    const [state, action, pending] = useActionState(updateProfileAction, INITIAL_FORM_STATE);
    const [name, setName] = useState(user.name);
    const [phone, setPhone] = useState(maskPhone(user.phone ?? ''));
    useActionToast(state);
    useEffect(() => {
        setName(user.name);
        setPhone(maskPhone(user.phone ?? ''));
    }, [user.name, user.phone]);
    const changed = name !== user.name || phone !== maskPhone(user.phone ?? '');

    return (
        <form action={action} className="flex flex-col gap-6">
            <FormPendingOverlay message="Salvando perfil…" />
            <div className="grid gap-4 sm:grid-cols-2">
                <PillInput
                    className={FILTER_PILL_CLASS}
                    id="profile-name"
                    name="name"
                    label="Nome"
                    value={name}
                    onChange={event => setName(event.target.value)}
                    autoComplete="name"
                    required
                    maxLength={100}
                    errors={state.fieldErrors?.name}
                />
                <PillInput
                    className={FILTER_PILL_CLASS}
                    id="profile-phone"
                    name="phone"
                    label="Telefone"
                    type="tel"
                    value={phone}
                    onChange={event => setPhone(maskPhone(event.target.value))}
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="(00) 00000-0000"
                    maxLength={15}
                    errors={state.fieldErrors?.phone}
                />
                <div className="min-w-0 sm:col-span-2">
                    <PillInput
                        className={cn(
                            FILTER_PILL_CLASS,
                            'bg-muted/25 text-muted-foreground border-border/50 border shadow-none',
                        )}
                        id="profile-email"
                        name="email"
                        label="E-mail"
                        type="email"
                        value={user.email}
                        readOnly
                    />
                    <p className="text-muted-foreground mt-2 pl-4 text-xs">
                        O e-mail de acesso não pode ser alterado aqui.
                    </p>
                </div>
            </div>
            <FormActions fixed>
                <Button
                    type="button"
                    variant="cancel"
                    size="action"
                    disabled={!changed || pending}
                    onClick={onReset}
                >
                    Cancelar
                </Button>
                <ConfirmSubmitButton
                    disabled={!changed || pending}
                    confirmTitle="Salvar dados pessoais?"
                    confirmDescription="Seu nome e telefone serão atualizados no Kontal."
                    confirmLabel="Salvar alterações"
                    appearance="save"
                >
                    <Save className="text-accent size-4" aria-hidden="true" />
                    Salvar alterações
                </ConfirmSubmitButton>
            </FormActions>
        </form>
    );
}
