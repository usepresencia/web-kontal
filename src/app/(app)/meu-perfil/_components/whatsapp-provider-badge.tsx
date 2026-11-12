import { Badge } from '@/lib/_components/ui/badge';
import type { WhatsAppConnection } from '@/lib/api/schemas/whatsapp';

const PROVIDER_LABELS: Record<WhatsAppConnection['provider'], string> = {
    META: 'API WhatsApp Business',
    EVOLUTION: 'API WhatsApp Presencia',
};

/** Etiqueta com o tipo de conexão: API WhatsApp Business (Meta) ou API WhatsApp Presencia (Evolution). */
export function WhatsAppProviderBadge({ provider }: { provider: WhatsAppConnection['provider'] }) {
    return <Badge>{PROVIDER_LABELS[provider]}</Badge>;
}
