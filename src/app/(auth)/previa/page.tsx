import { loginPath } from '@/lib/auth/paths';
import { SITE } from '@/lib/config/site';

export default function LinkPreviewPage() {
    return (
        <main className="flex min-h-screen items-center justify-center p-8">
            <div className="max-w-md space-y-4 text-center">
                <h1 className="text-2xl font-bold">{SITE.name}</h1>
                <p className="text-muted-foreground">{SITE.description}</p>
                <a href={loginPath()} className="text-foreground text-sm font-medium underline">
                    Entrar
                </a>
            </div>
        </main>
    );
}
