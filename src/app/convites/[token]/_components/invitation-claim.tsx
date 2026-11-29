'use client';

import {
    acceptFromLinkAction,
    createPasswordUrlAction,
    loginToAcceptAction,
    switchAccountAction,
} from '@/actions/invitation-claim';
import { Button } from '@/lib/_components/ui/button';
import { LoadingOverlay } from '@/lib/_components/ui/loading-overlay';
import type { InvitationPreview } from '@/lib/api/schemas/invitation-claim';
import { membershipRoleLabel } from '@/lib/api/schemas/tenant';
import { Building2, Check } from 'lucide-react';
import { useEffect, useState, useTransition } from 'react';

/** Convite aberto pelo link: sem sessão, leva ao auth; com sessão, aceita e entra. */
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
    const [otherAccount, setOtherAccount] = useState(false);
    const [entering, setEntering] = useState(false);
    const [leaving, setLeaving] = useState(false);

    useEffect(() => {
        const restore = (event: PageTransitionEvent) => {
            if (event.persisted) setLeaving(false);
        };
        window.addEventListener('pageshow', restore);
        return () => window.removeEventListener('pageshow', restore);
    }, []);

    const accept = async () => {
        setEntering(true);
        const result = await acceptFromLinkAction(preview.id);
        setEntering(false);
        if (result.otherAccount) setOtherAccount(true);
        else setError(result.message ?? 'Não foi possível aceitar o convite.');
    };
    const leaveTo = (url: string) => {
        setLeaving(true);
        window.location.assign(url);
    };
    const start = () =>
        startTransition(async () => {
            setError(null);
            if (signedIn) return accept();
            if (preview.account === 'PASSWORD') {
                const login = await loginToAcceptAction(token);
                if (login) leaveTo(login.url);
                return;
            }
            const password = await createPasswordUrlAction(token);
            if (password.ok) leaveTo(password.url);
            else setError(password.message);
        });

    return (
        <section className="bg-card space-y-4 rounded-2xl p-5 shadow-sm">
            <LoadingOverlay isLoading={entering} message="Entrando na empresa…" />
            <LoadingOverlay isLoading={leaving} message="Abrindo o login…" />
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
                    disabled={pending || leaving}
                    onClick={start}
                >
                    <Check className="text-accent size-4" aria-hidden="true" />
                    {pending ? 'Abrindo…' : 'Aceitar convite'}
                </Button>
            )}
            {error && !entering && (
                <p role="alert" className="text-destructive text-sm">
                    {error}
                </p>
            )}
        </section>
    );
}
