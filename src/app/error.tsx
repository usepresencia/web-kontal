'use client';

import { Button } from '@/lib/_components/ui/button';

export default function ErrorPage({ reset }: { reset: () => void }) {
    return (
        <main className="flex min-h-screen items-center justify-center p-8">
            <div className="max-w-md space-y-4 text-center">
                <h1 className="text-2xl font-bold">O Kontal está indisponível no momento.</h1>
                <Button variant="save" size="action" onClick={reset}>
                    Tentar de novo
                </Button>
            </div>
        </main>
    );
}
