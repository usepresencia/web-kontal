import { Button } from '@/lib/_components/ui/button';
import { LOGIN_PATH } from '@/lib/auth/paths';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Acesso', robots: { index: false } };

const RETRY_LOGIN = { href: LOGIN_PATH, label: 'Entrar de novo' };

const INVALID_LOGIN = {
    title: 'Não foi possível entrar',
    message: 'O pedido de acesso expirou ou já foi usado.',
    action: RETRY_LOGIN,
};

const PROBLEMS: Record<string, typeof INVALID_LOGIN> = {
    indisponivel: {
        title: 'O Kontal está indisponível',
        message: 'Tente entrar novamente em instantes.',
        action: RETRY_LOGIN,
    },
    saida: {
        title: 'Não foi possível sair',
        message: 'Sua sessão continua aberta. Tente sair de novo em instantes.',
        action: { href: '/', label: 'Voltar ao Kontal' },
    },
};

export default async function AccessErrorPage({
    searchParams,
}: {
    searchParams: Promise<{ motivo?: string }>;
}) {
    const motivo = (await searchParams).motivo ?? '';
    const { title, message, action } = Object.hasOwn(PROBLEMS, motivo)
        ? PROBLEMS[motivo]
        : INVALID_LOGIN;
    return (
        <main className="flex min-h-screen items-center justify-center p-8">
            <div className="max-w-md space-y-4 text-center">
                <h1 className="text-2xl font-bold">{title}</h1>
                <p className="text-muted-foreground">{message}</p>
                <Button asChild variant="save" size="action">
                    <a href={action.href}>{action.label}</a>
                </Button>
            </div>
        </main>
    );
}
