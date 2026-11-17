'use client';

import {
    loginToAcceptAction,
    setPasswordAction,
    startInvitationSessionAction,
} from '@/actions/invitation-claim';
import { acceptInvitationAction } from '@/actions/invitations';
import { logoutAction } from '@/actions/session';
import { Button } from '@/lib/_components/ui/button';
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
    const [error, setError] = useState<string | null>(null);
    const [askPassword, setAskPassword] = useState(false);
    const [otherAccount, setOtherAccount] = useState(false);

    const accept = async () => {
        const result = await acceptInvitationAction(preview.id);
        if (result.ok) return;
        if (signedIn && !askPassword) setOtherAccount(true);
        else setError(result.message ?? 'Não foi possível aceitar o convite.');
    };
    const start = () =>
        startTransition(async () => {
            setError(null);
            if (signedIn) return accept();
            if (preview.account === 'PASSWORD') return loginToAcceptAction(token);
            const session = await startInvitationSessionAction(token);
            if (session.ok) setAskPassword(true);
            else setError(session.message ?? 'Não foi possível abrir o convite.');
        });
    const savePassword = (password: string) =>
        startTransition(async () => {
            const saved = await setPasswordAction(password);
            if (!saved.ok) return setError(saved.message ?? 'Não foi possível salvar a senha.');
            await accept();
        });

    return (
        <section className="bg-card space-y-4 rounded-2xl p-5 shadow-sm">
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
                        onClick={() => startTransition(() => logoutAction())}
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
            {error && !askPassword && (
                <p role="alert" className="text-destructive text-sm">
                    {error}
                </p>
            )}
            <SetPasswordDialog
                open={askPassword}
                pending={pending}
                error={error}
                onSubmit={savePassword}
                onClose={() => setAskPassword(false)}
            />
        </section>
    );
}
