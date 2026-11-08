'use client';

import {
    inviteUserAction,
    resendInvitationAction,
    revokeInvitationAction,
    type InvitationFormState,
} from '@/actions/invitations';
import { FilterButton } from '@/lib/_components/filter-button';
import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { FilterForm } from '@/lib/_components/filter-form';
import { Pagination } from '@/lib/_components/pagination';
import { PillInput, PillSelect } from '@/lib/_components/pill-fields';
import { Button } from '@/lib/_components/ui/button';
import { ConfirmationDialog } from '@/lib/_components/ui/confirmation-dialog';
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
import { useActionToast } from '@/lib/_components/use-action-toast';
import { usePaginationQuery } from '@/lib/_hooks/use-pagination-query';
import { INITIAL_FORM_STATE } from '@/lib/_utils/form';
import { notifyResult } from '@/lib/_utils/notify';
import type { Page } from '@/lib/_utils/pagination';
import type { CompanyUser } from '@/lib/api/schemas/invitation';
import type { Me } from '@/lib/api/schemas/session';
import { MEMBERSHIP_ROLE_OPTIONS, membershipRoleLabel } from '@/lib/api/schemas/tenant';
import { Search, UserRoundPlus, Users } from 'lucide-react';
import { useActionState, useCallback, useEffect, useState, useTransition } from 'react';

function InviteUserForm({
    onSaved,
    onPendingChange,
}: {
    onSaved: () => void;
    onPendingChange: (pending: boolean) => void;
}) {
    const [role, setRole] = useState('OPERATIONAL');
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
                {state.message && !state.ok && (
                    <p role="alert" className="text-negative text-sm">
                        {state.message}
                    </p>
                )}
                {state.fieldErrors && (
                    <p role="alert" className="text-negative text-sm">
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
                    <Button type="submit" variant="save" size="action" disabled={pending}>
                        <UserRoundPlus className="text-accent size-4" aria-hidden="true" />
                        {pending ? 'Enviando…' : 'Enviar convite'}
                    </Button>
                </DialogFooter>
            </fieldset>
        </form>
    );
}
function InviteUserDialog() {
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

export function UsersPanel({
    currentUser,
    page,
    search = '',
    canManage,
}: {
    currentUser: Pick<Me, 'id' | 'name' | 'email'>;
    page: Page<CompanyUser>;
    search?: string;
    canManage: boolean;
}) {
    const pagination = usePaginationQuery();
    const [pending, startTransition] = useTransition();
    const [cancelId, setCancelId] = useState<string | null>(null);
    const users = page.items;

    return (
        <section aria-label="Usuários da empresa" className="bg-card rounded-2xl p-5 shadow-sm">
            <div className="mb-5 flex items-start gap-3">
                <span className="bg-background/80 flex size-11 shrink-0 items-center justify-center rounded-2xl">
                    <Users className="size-5" aria-hidden="true" />
                </span>
                <div>
                    <h2 className="font-display text-foreground text-lg font-semibold">Usuários</h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Pessoas com acesso a esta empresa.
                    </p>
                </div>
            </div>
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <FilterForm className="flex min-w-0 flex-1 items-center gap-3">
                    <input type="hidden" name="secao" value="usuarios" />
                    <input type="hidden" name="pageSize" value={page.pageSize} />
                    <div className="relative min-w-0 flex-1 sm:max-w-72">
                        <Search
                            className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2"
                            aria-hidden="true"
                        />
                        <input
                            type="search"
                            aria-label="Buscar usuários por nome ou e-mail"
                            placeholder="Buscar por nome ou e-mail"
                            name="search"
                            defaultValue={search}
                            key={search}
                            className={`${FILTER_PILL_CLASS} placeholder:text-muted-foreground focus-visible:ring-ring w-full pl-10 text-sm outline-none focus-visible:ring-2`}
                        />
                    </div>
                    <FilterButton label="Buscar" />
                </FilterForm>
                {canManage && <InviteUserDialog />}
            </div>
            <div
                className="bg-background/60 text-muted-foreground hidden grid-cols-[minmax(0,1fr)_8rem_6rem] gap-4 rounded-xl px-3 py-3 text-xs font-medium uppercase md:grid"
                aria-hidden="true"
            >
                <span>Usuário</span>
                <span>Função</span>
                <span>Status</span>
            </div>
            <div aria-live="polite">
                {users.length ? (
                    <ul className="space-y-1" aria-label="Lista de usuários">
                        {users.map(user => (
                            <li
                                key={user.id}
                                className="grid min-w-0 gap-3 px-3 py-4 md:grid-cols-[minmax(0,1fr)_8rem_6rem] md:items-center md:gap-4"
                            >
                                <div className="flex min-w-0 items-center gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                                    >
                                        {user.name.trim().slice(0, 1).toUpperCase() || 'U'}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-foreground text-sm font-medium break-words">
                                            {user.name}{' '}
                                            {user.userId === currentUser.id && (
                                                <span className="text-muted-foreground text-xs font-normal">
                                                    (você)
                                                </span>
                                            )}
                                        </p>
                                        <p className="text-muted-foreground mt-0.5 text-xs break-all">
                                            {user.email}
                                        </p>
                                    </div>
                                </div>
                                <p className="text-muted-foreground text-sm">
                                    <span className="md:sr-only">Função: </span>
                                    {membershipRoleLabel(user.role)}
                                </p>
                                <div>
                                    <span
                                        className={
                                            user.status === 'ACTIVE'
                                                ? 'bg-accent text-accent-foreground inline-flex rounded-full px-3 py-1 text-xs font-medium'
                                                : 'bg-background text-muted-foreground inline-flex rounded-full px-3 py-1 text-xs font-medium'
                                        }
                                    >
                                        {
                                            {
                                                ACTIVE: 'Ativo',
                                                PENDING: 'Convidado',
                                                EXPIRED: 'Expirado',
                                                REVOKED: 'Cancelado',
                                            }[user.status]
                                        }
                                    </span>
                                    {user.deliveryStatus === 'FAILED' && (
                                        <p className="text-negative mt-1 text-xs">Falha no envio</p>
                                    )}
                                    {canManage &&
                                        (user.status === 'PENDING' ||
                                            user.status === 'EXPIRED') && (
                                            <div className="mt-2 flex flex-wrap gap-2">
                                                <Button
                                                    type="button"
                                                    variant="link"
                                                    size="sm"
                                                    className="h-auto p-0 text-xs"
                                                    disabled={pending}
                                                    onClick={() =>
                                                        startTransition(async () => {
                                                            const result =
                                                                await resendInvitationAction(
                                                                    user.id,
                                                                );
                                                            notifyResult(
                                                                result,
                                                                {
                                                                    title: 'Convite reenviado',
                                                                    message: 'Convite reenviado.',
                                                                },
                                                                'Falha ao reenviar.',
                                                            );
                                                        })
                                                    }
                                                >
                                                    Reenviar
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="link"
                                                    size="sm"
                                                    className="text-muted-foreground h-auto p-0 text-xs"
                                                    disabled={pending}
                                                    onClick={() => setCancelId(user.id)}
                                                >
                                                    Cancelar convite
                                                </Button>
                                            </div>
                                        )}
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-muted-foreground px-3 py-8 text-center text-sm">
                        Nenhum usuário encontrado para esta busca.
                    </p>
                )}
            </div>
            <Pagination
                page={page.page}
                pageSize={page.pageSize}
                total={page.total}
                onPageChange={pagination.onPageChange}
                onPageSizeChange={pagination.onPageSizeChange}
                pageSizeLabel="Usuários por página:"
            />
            {!canManage && (
                <p className="text-muted-foreground mt-4 text-xs">
                    Somente o proprietário pode gerenciar convites.
                </p>
            )}
            <ConfirmationDialog
                open={cancelId !== null}
                onOpenChange={open => {
                    if (!open) setCancelId(null);
                }}
                title="Cancelar convite?"
                description="A pessoa não poderá mais aceitar este convite."
                confirmLabel="Cancelar convite"
                onConfirm={async () => {
                    if (!cancelId) return;
                    const result = await revokeInvitationAction(cancelId);
                    notifyResult(
                        result,
                        { title: 'Convite cancelado', message: 'O convite foi cancelado.' },
                        'Não foi possível cancelar.',
                    );
                }}
            />
        </section>
    );
}
