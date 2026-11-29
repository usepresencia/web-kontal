import type { ConsentView } from '@/lib/api/schemas/party-consent';

const shortDate = (iso: string | null) =>
    iso
        ? new Date(iso).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              timeZone: 'America/Sao_Paulo',
          })
        : '';

/** Estado do consentimento de e-mail em uma frase, com a origem e a data. */
export function emailConsentLabel(view: ConsentView): string {
    const date = shortDate(view.changedAt);
    if (view.status === 'OPTED_OUT')
        return view.source === 'OWNER'
            ? `Desligado pelo dono em ${date}`
            : `Descadastrado pelo cliente em ${date}`;
    return view.source === 'OWNER' ? `Ativado pelo dono em ${date}` : 'Ativo';
}

/** Estado do consentimento de WhatsApp em uma frase, com a origem e a data. */
export function whatsappConsentLabel(view: ConsentView): string {
    const date = shortDate(view.changedAt);
    const byOwner = view.source === 'OWNER';
    switch (view.status) {
        case 'PENDING':
            return 'Aguardando resposta';
        case 'ACCEPTED':
            return byOwner ? `Ativado pelo dono em ${date}` : `Aceito pelo cliente em ${date}`;
        case 'REFUSED':
            return byOwner ? `Desligado pelo dono em ${date}` : `Recusou em ${date}`;
        default:
            return 'Sem consentimento';
    }
}
