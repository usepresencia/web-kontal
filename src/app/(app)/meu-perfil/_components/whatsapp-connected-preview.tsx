'use client';
import { useState } from 'react';
import { createWhatsAppDevTransport } from '../_utils/whatsapp-dev-transport';
import { isWhatsAppDevMode } from '../_utils/whatsapp-preview';
import { WhatsAppIntegrationFlow } from './whatsapp-integration-flow';
export function WhatsAppConnectedPreview({
    initialMode = 'official',
    initialConnected = false,
    canManage = false,
}: {
    initialMode?: 'official' | 'qr';
    initialConnected?: boolean;
    canManage?: boolean;
}) {
    const [preview] = useState(() =>
        isWhatsAppDevMode() ? createWhatsAppDevTransport(initialMode, initialConnected) : null,
    );
    if (!preview) return null;
    return (
        <WhatsAppIntegrationFlow
            connections={preview.initialConnection ? [preview.initialConnection] : []}
            canManage={canManage}
            transport={preview.transport}
            options={{ evolutionAvailable: true, meta: null }}
        />
    );
}
