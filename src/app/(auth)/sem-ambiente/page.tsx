import { BackToLogin } from '@/lib/_components/back-to-login';
import { LogoMark } from '@/lib/_components/shell/logo';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Sem ambiente', robots: { index: false } };

/** Aviso de que a empresa escolhida no auth não tem ambiente no Kontal, no layout do login. */
export default function NoEnvironmentPage() {
    return (
        <div className="bg-sidebar text-sidebar-foreground grid min-h-dvh lg:grid-cols-2">
            <aside className="relative hidden p-12 lg:flex lg:flex-col">
                <span className="flex items-center gap-3">
                    <LogoMark />
                    <span className="text-xl font-bold tracking-tight">Kontal</span>
                </span>
            </aside>
            <div className="bg-background text-foreground flex flex-col px-4 py-8 sm:px-10 lg:rounded-l-3xl">
                <main className="m-auto w-full max-w-md">
                    <div className="mb-10 flex items-center gap-3 lg:hidden">
                        <LogoMark className="fill-foreground" />
                        <span className="text-xl font-bold tracking-tight">Kontal</span>
                    </div>
                    <header className="mb-8">
                        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                            Empresa sem ambiente
                        </h1>
                        <p className="text-muted-foreground mt-4 text-lg">
                            A empresa escolhida ainda não tem um ambiente no Kontal. Volte ao login
                            para escolher outra empresa.
                        </p>
                    </header>
                    <BackToLogin label="Voltar para o login" />
                </main>
            </div>
        </div>
    );
}
