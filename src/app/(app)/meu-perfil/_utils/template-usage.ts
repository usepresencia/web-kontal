/** Usos de template que o dono escolhe no painel; os demais vínculos são feitos pelo Kontal. */
export type TemplateUsage = 'invitation' | 'notification';

/** Indica se o vínculo devolvido pela API é de um uso escolhido no painel. */
export function isTemplateUsage(purpose: string | undefined): purpose is TemplateUsage {
    return purpose === 'invitation' || purpose === 'notification';
}
