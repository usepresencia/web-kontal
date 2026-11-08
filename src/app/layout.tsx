import { BusyProvider } from '@/lib/_components/busy-provider';
import { FlashToast } from '@/lib/_components/flash-toast';
import { ToastProvider } from '@/lib/_components/ui/toast-provider';
import { rootMetadata } from '@/lib/config/metadata';
import { styleNonceScript } from '@/lib/security/csp';
import { Inter, Space_Grotesk } from 'next/font/google';
import { headers } from 'next/headers';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
    subsets: ['latin'],
    variable: '--font-space-grotesk',
    display: 'swap',
});

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-inter',
    display: 'swap',
});

export const metadata = rootMetadata;

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    // Ler os cabeçalhos torna toda página dinâmica, o que permite ao Next aplicar o nonce da CSP.
    const nonce = (await headers()).get('x-nonce') ?? '';

    return (
        <html lang="pt-BR" className={`${spaceGrotesk.variable} ${inter.variable}`}>
            <body className="bg-background text-foreground antialiased">
                {/* O navegador oculta o atributo nonce após o parsing, mantendo a propriedade
                    .nonce e a CSP. Essa diferença intencional fica restrita a este script SSR. */}
                <script id="csp-nonce" nonce={nonce} suppressHydrationWarning>
                    {styleNonceScript(nonce)}
                </script>
                <BusyProvider>{children}</BusyProvider>
                <ToastProvider />
                <FlashToast />
            </body>
        </html>
    );
}
