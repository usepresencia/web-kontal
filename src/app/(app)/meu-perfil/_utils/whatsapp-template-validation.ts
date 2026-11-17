import type { TemplateButton } from '@/lib/api/schemas/whatsapp-template';

export interface TemplateFormValues {
    name: string;
    body: string;
    auth: boolean;
    isEvolution: boolean;
    variables: number[];
    step: 'form' | 'examples';
    examples: Record<number, string>;
    buttons: TemplateButton[];
    headerMode: string;
}

/** Resultado da validação: um erro para mostrar, a passagem para a etapa de exemplos ou nada a corrigir. */
export type TemplateFormCheck = { error: string } | { next: 'examples' } | null;

/** Valida os campos do template antes do envio, na ordem em que o usuário os preenche. */
export function checkTemplateForm(values: TemplateFormValues): TemplateFormCheck {
    const { name, body, auth, isEvolution, variables, step, examples, buttons, headerMode } =
        values;
    if (!/^[a-z][a-z0-9_]{0,99}$/.test(name))
        return { error: 'Use letras minúsculas, números e sublinhado no nome.' };
    if (!auth && !body.trim()) return { error: 'Informe o corpo da mensagem.' };
    if (!auth && variables.some((number, index) => number !== index + 1))
        return { error: 'As variáveis devem começar em {{1}} e seguir em sequência.' };
    if (buttons.some(button => button.type === 'URL' && !button.link))
        return { error: 'Escolha o link do botão Abrir site.' };
    const needsExamples = !isEvolution && !auth && variables.length > 0;
    if (needsExamples && step === 'form') return { next: 'examples' };
    if (needsExamples && variables.some(number => !examples[number]?.trim()))
        return { error: 'Preencha um exemplo para cada variável.' };
    if (isEvolution) {
        const replies = buttons.filter(button => button.type === 'QUICK_REPLY').length;
        if ((replies && replies !== buttons.length) || buttons.length > (replies ? 3 : 2))
            return {
                error: 'Use até três respostas rápidas ou até dois botões de link/telefone, sem misturar os tipos.',
            };
        if (buttons.length && ['VIDEO', 'DOCUMENT'].includes(headerMode))
            return {
                error: 'Para vídeo e PDF, remova os botões. Botões podem acompanhar texto ou imagem.',
            };
    }
    return null;
}
