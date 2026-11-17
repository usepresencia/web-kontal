'use client';

import {
    acceptFromLinkAction,
    loginToAcceptAction,
    setPasswordAction,
    startInvitationSessionAction,
    switchAccountAction,
} from '@/actions/invitation-claim';
import { Button } from '@/lib/_components/ui/button';
import { LoadingOverlay } from '@/lib/_components/ui/loading-overlay';
import type { InvitationPreview } from '@/lib/api/schemas/invitation-claim';
import { membershipRoleLabel } from '@/lib/api/schemas/tenant';
import { Building2, Check } from 'lucide-react';
import { useState, useTransition } from 'react';
import { SetPasswordDialog } from './set-password-dialog';

/** Convite aberto pelo link: aceitar entra no Kontal, pedindo a senha no primeiro acesso. */
export function InvitationClaim({
    token,
    preview,
    signedIn,
}: {
    token: string;
    preview: InvitationPreview;
    signedIn: boolean;
}) {
    const [pending, startTransition] = useTransition();
    // Só salvar a senha prende o modal; abrir a sessão não.
    const [saving, startSaving] = useTransition();
    const [error, setError] = useState<string | null>(null);
    const [askPassword, setAskPassword] = useState(false);
    const [otherAccount, setOtherAccount] = useState(false);
    // Etapas já feitas nesta tela: a sessão aberta pelo link e a senha salva.
    const [sessionStarted, setSessionStarted] = useState(false);
    const [passwordSet, setPasswordSet] = useState(false);
    const [entering, setEntering] = useState(false);

    const accept = async () => {
        setEntering(true);
        const result = await acceptFromLinkAction(preview.id);
        setEntering(false);
        if (result.otherAccount) setOtherAccount(true);
        else setError(result.message ?? 'Não foi possível aceitar o convite.');
    };
    const start = () =>
        startTransition(async () => {
            setError(null);
            if (signedIn || passwordSet) return accept();
            if (sessionStarted) return setAskPassword(true);
            if (preview.account === 'PASSWORD') return loginToAcceptAction(token);
            const session = await startInvitationSessionAction(token);
            if (!session.ok)
                return setError(session.message ?? 'Não foi possível abrir o convite.');
            setSessionStarted(true);
            setAskPassword(true);
        });
    const savePassword = (password: string) =>
        startSaving(async () => {
            const saved = await setPasswordAction(password);
            if (!saved.ok) return setError(saved.message ?? 'Não foi possível salvar a senha.');
            setPasswordSet(true);
            setAskPassword(false);
            await accept();
        });

    return (
        <section className="bg-card space-y-4 rounded-2xl p-5 shadow-sm">
            <LoadingOverlay isLoading={entering} message="Entrando na empresa…" />
            <div className="flex items-start gap-3">
                <Building2 className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                    <h2 className="font-display text-lg font-semibold break-words">
                        {preview.companyName}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Papel: {membershipRoleLabel(preview.role)}
                    </p>
                    <p className="text-muted-foreground mt-1 text-xs">
                        Convite para {preview.invitedEmail}
                    </p>
                </div>
            </div>
            {otherAccount ? (
                <div className="space-y-3">
                    <p role="alert" className="text-sm">
                        Este convite é para {preview.invitedEmail}.
                    </p>
                    <Button
                        variant="cancel"
                        size="action"
                        className="w-full"
                        onClick={() => startTransition(() => switchAccountAction(token))}
                    >
                        Sair e entrar com outra conta
                    </Button>
                </div>
            ) : (
                <Button
                    variant="save"
                    size="action"
                    className="w-full"
                    disabled={pending}
                    onClick={start}
                >
                    <Check className="text-accent size-4" aria-hidden="true" />
                    {pending && !askPassword ? 'Abrindo…' : 'Aceitar convite'}
                </Button>
            )}
            {error && !askPassword && !entering && (
                <p role="alert" className="text-destructive text-sm">
                    {error}
                </p>
            )}
            <SetPasswordDialog
                open={askPassword}
                pending={saving}
                error={error}
                onSubmit={savePassword}
                onClose={() => setAskPassword(false)}
            />
        </section>
    );
}
