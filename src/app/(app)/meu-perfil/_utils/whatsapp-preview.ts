/** A simulação do WhatsApp é restrita ao desenvolvimento. */
export function isWhatsAppDevMode(): boolean {
    return process.env.NODE_ENV === 'development';
}
