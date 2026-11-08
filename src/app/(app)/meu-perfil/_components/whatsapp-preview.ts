/** A query de prévia nunca habilita o estado conectado fora do desenvolvimento. */
export function isWhatsAppConnectedPreview(value: unknown): boolean {
    return process.env.NODE_ENV === 'development' && value === 'conectado';
}
