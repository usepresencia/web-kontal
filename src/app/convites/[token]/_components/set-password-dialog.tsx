'use client';

import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillInput } from '@/lib/_components/pill-fields';
import { Button } from '@/lib/_components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/lib/_components/ui/dialog';
import { KeyRound } from 'lucide-react';
import { useState } from 'react';

const MIN_PASSWORD = 8;

/** Modal do primeiro acesso pelo convite: define a senha antes de entrar na empresa. */
export function SetPasswordDialog({
    open,
    pending,
    error,
    onSubmit,
    onClose,
}: {
    open: boolean;
    pending: boolean;
    error: string | null;
    onSubmit: (password: string) => void;
    onClose: () => void;
}) {
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [problem, setProblem] = useState<string | null>(null);
    const submit = () => {
        if (password.length < MIN_PASSWORD) return setProblem('Use ao menos 8 caracteres.');
        if (password !== confirmation) return setProblem('As senhas não conferem.');
        setProblem(null);
        onSubmit(password);
    };
    return (
        <Dialog open={open} onOpenChange={next => !next && !pending && onClose()}>
            <DialogContent className="max-w-md rounded-3xl p-6">
                <DialogHeader>
                    <DialogTitle className="font-display flex items-center gap-2 text-xl font-bold">
                        <KeyRound className="text-primary size-5" aria-hidden="true" />
                        Defina sua senha
                    </DialogTitle>
                    <DialogDescription>
                        É o seu primeiro acesso. Com a senha, você entra no Kontal pelo login de
                        sempre.
                    </DialogDescription>
                </DialogHeader>
                <form
                    id="set-password-form"
                    className="space-y-3"
                    onSubmit={event => {
                        event.preventDefault();
                        submit();
                    }}
                >
                    <PillInput
                        label="Senha"
                        name="password"
                        type="password"
                        autoComplete="new-password"
                        value={password}
                        onChange={event => setPassword(event.target.value)}
                        maxLength={128}
                        required
                        className={FILTER_PILL_CLASS}
                    />
                    <PillInput
                        label="Confirme a senha"
                        name="password-confirmation"
                        type="password"
                        autoComplete="new-password"
                        value={confirmation}
                        onChange={event => setConfirmation(event.target.value)}
                        maxLength={128}
                        required
                        className={FILTER_PILL_CLASS}
                    />
                    <p className="text-muted-foreground text-xs">Mínimo de 8 caracteres.</p>
                    {(problem ?? error) && (
                        <p role="alert" className="text-destructive text-sm">
                            {problem ?? error}
                        </p>
                    )}
                </form>
                <DialogFooter>
                    <Button
                        type="submit"
                        form="set-password-form"
                        variant="save"
                        size="action"
                        disabled={pending}
                    >
                        {pending ? 'Salvando…' : 'Salvar e entrar'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
