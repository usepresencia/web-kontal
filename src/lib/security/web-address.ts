/** Indica se o texto é um endereço http ou https, o único tipo de destino externo aceito. */
export function isWebAddress(value: string): boolean {
    try {
        return ['http:', 'https:'].includes(new URL(value).protocol);
    } catch {
        return false;
    }
}
