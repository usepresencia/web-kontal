const LABELS: Record<string, string> = { ASAAS: 'Asaas' };

/** Nome do banco para o selo da movimentação; um banco novo aparece pelo código até ganhar nome. */
export function providerLabel(provider: string): string {
    return Object.hasOwn(LABELS, provider) ? LABELS[provider] : provider;
}
