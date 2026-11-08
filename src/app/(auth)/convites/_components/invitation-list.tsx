'use client';
import { acceptInvitationAction } from '@/actions/invitations';
import { Button } from '@/lib/_components/ui/button';
import { notify } from '@/lib/_utils/notify';
import type { MyInvitation } from '@/lib/api/schemas/invitation';
import { membershipRoleLabel } from '@/lib/api/schemas/tenant';
import { Building2, Check } from 'lucide-react';
import { useState, useTransition } from 'react';

export function InvitationList({ invitations }: { invitations: MyInvitation[] }) {
    const [pending, startTransition] = useTransition();
    const [selected, setSelected] = useState<string | null>(null);
    return (
        <ul className="space-y-4">
            {invitations.map(invite => (
                <li key={invite.id} className="bg-card space-y-4 rounded-2xl p-5 shadow-sm">
                    <div className="flex items-start gap-3">
                        <Building2
                            className="text-muted-foreground size-5 shrink-0"
                            aria-hidden="true"
                        />
                        <div className="min-w-0">
                            <h2 className="font-display text-lg font-semibold break-words">
                                {invite.companyName}
                            </h2>
                            <p className="text-muted-foreground text-sm">
                                Acesso: {membershipRoleLabel(invite.role)}
                            </p>
                            <p className="text-muted-foreground mt-1 text-xs">
                                Válido até{' '}
                                {new Intl.DateTimeFormat('pt-BR', {
                                    timeZone: 'America/Sao_Paulo',
                                }).format(new Date(invite.expiresAt))}
                            </p>
                        </div>
                    </div>
                    <Button
                        variant="save"
                        size="action"
                        className="w-full"
                        disabled={pending}
                        onClick={() => {
                            setSelected(invite.id);
                            startTransition(async () => {
                                const result = await acceptInvitationAction(invite.id);
                                if (!result.ok)
                                    notify(
                                        'error',
                                        result.message ?? 'Não foi possível aceitar o convite.',
                                    );
                            });
                        }}
                    >
                        <Check className="text-accent size-4" aria-hidden="true" />
                        {pending && selected === invite.id ? 'Aceitando…' : 'Aceitar convite'}
                    </Button>
                </li>
            ))}
        </ul>
    );
}
