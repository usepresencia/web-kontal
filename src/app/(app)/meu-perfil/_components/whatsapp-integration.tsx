'use client';
import type { WhatsAppConnection, WhatsAppOptions } from '@/lib/api/schemas/whatsapp';
import { lazy, Suspense } from 'react';
import { isWhatsAppDevMode } from '../_utils/whatsapp-preview';
import { WhatsAppIntegrationFlow } from './whatsapp-integration-flow';
/** A simulação de desenvolvimento só é baixada quando renderizada, e o guard impede isso em produção. */
const WhatsAppConnectedPreview = lazy(() =>
    import('./whatsapp-connected-preview').then(module => ({
        default: module.WhatsAppConnectedPreview,
    })),
);

export function WhatsAppIntegration({
    previewMode = 'official',
    previewConnected = false,
    canManage = false,
    ...props
}: {
    connections?: WhatsAppConnection[];
    options?: WhatsAppOptions;
    canManage?: boolean;
    previewMode?: 'official' | 'qr';
    previewConnected?: boolean;
}) {
    if (isWhatsAppDevMode())
        return (
            <Suspense fallback={null}>
                <WhatsAppConnectedPreview
                    initialMode={previewMode}
                    initialConnected={previewConnected}
                    canManage={canManage}
                />
            </Suspense>
        );
    return <WhatsAppIntegrationFlow {...props} canManage={canManage} />;
}
