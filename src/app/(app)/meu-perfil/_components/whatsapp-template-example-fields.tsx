import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillInput } from '@/lib/_components/pill-fields';

/** Segunda etapa da Meta: um exemplo de valor para cada variável do corpo. */
export function WhatsAppTemplateExampleFields({
    variables,
    examples,
    onChange,
}: {
    variables: number[];
    examples: Record<number, string>;
    onChange: (examples: Record<number, string>) => void;
}) {
    return (
        <>
            <h3 className="font-medium">Exemplos das variáveis</h3>
            <p className="text-muted-foreground text-sm">
                A Meta usa estes exemplos na análise. Não informe dados reais de clientes.
            </p>
            {variables.map(number => (
                <PillInput
                    key={number}
                    label={`Exemplo de {{${number}}}`}
                    name={`example-${number}`}
                    value={examples[number] ?? ''}
                    onChange={e => onChange({ ...examples, [number]: e.target.value })}
                    required
                    maxLength={200}
                    className={FILTER_PILL_CLASS}
                />
            ))}
        </>
    );
}
