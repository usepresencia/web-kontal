'use client';

import { cn } from '@/lib/_utils/cn';
import type { WhatsAppConnection } from '@/lib/api/schemas/whatsapp';
import * as Tabs from '@radix-ui/react-tabs';
import { FileText, MessageSquareReply, Smartphone } from 'lucide-react';
import type { ReactNode } from 'react';
import { PROFILE_TAB_LIST_CLASS, PROFILE_TAB_TRIGGER_CLASS } from '../_utils/profile-tab-styles';
import type { WhatsAppTemplateTransport } from '../_utils/whatsapp-template-transport';
import { AutoRepliesPanel } from './auto-replies-panel';
import { WhatsAppTemplatesPanel } from './whatsapp-templates-panel';

const TABS = [
    { value: 'status', label: 'Status Conexão', icon: Smartphone },
    { value: 'templates', label: 'Templates', icon: FileText },
    { value: 'respostas', label: 'Respostas', icon: MessageSquareReply },
];

/** Abas do gerenciamento da conexão: situação, templates e respostas automáticas. */
export function WhatsAppConnectionTabs({
    connection,
    status,
    templatesTransport,
}: {
    connection: WhatsAppConnection;
    status: ReactNode;
    templatesTransport?: WhatsAppTemplateTransport;
}) {
    return (
        <Tabs.Root defaultValue="status">
            <Tabs.List aria-label="Gerenciamento do WhatsApp" className={PROFILE_TAB_LIST_CLASS}>
                {TABS.filter(tab => tab.value !== 'respostas' || !templatesTransport).map(
                    ({ value, label, icon: Icon }) => (
                        <Tabs.Trigger
                            key={value}
                            value={value}
                            className={cn(
                                PROFILE_TAB_TRIGGER_CLASS,
                                'group text-muted-foreground hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-card',
                            )}
                        >
                            <Icon
                                className="group-data-[state=active]:text-accent size-4 shrink-0"
                                aria-hidden="true"
                            />
                            {label}
                        </Tabs.Trigger>
                    ),
                )}
            </Tabs.List>
            <Tabs.Content value="status" className="pt-5">
                {status}
            </Tabs.Content>
            <Tabs.Content value="templates">
                <WhatsAppTemplatesPanel
                    key={`${connection.id}:${connection.provider}`}
                    provider={connection.provider}
                    transport={templatesTransport}
                />
            </Tabs.Content>
            {!templatesTransport && (
                <Tabs.Content value="respostas">
                    <AutoRepliesPanel />
                </Tabs.Content>
            )}
        </Tabs.Root>
    );
}
