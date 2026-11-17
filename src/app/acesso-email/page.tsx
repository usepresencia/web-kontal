import type { Metadata } from 'next';
import { EmailAccess } from './email-access';

export const metadata: Metadata = {
    title: 'Acessar o Kontal',
    robots: { index: false, follow: false },
    referrer: 'no-referrer',
};

export default function EmailAccessPage() {
    return <EmailAccess />;
}
