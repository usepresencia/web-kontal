export interface Option {
    value: string;
    label: string;
}

/** Converte um mapa valor→rótulo em opções de seleção, mantendo só os valores permitidos quando informados. */
export function toOptions(labels: Record<string, string>, allowed?: string[]): Option[] {
    return Object.entries(labels)
        .filter(([value]) => !allowed || allowed.includes(value))
        .map(([value, label]) => ({ value, label }));
}
