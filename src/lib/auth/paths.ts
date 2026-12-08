export const LOGIN_PATH = '/api/auth/login';

/** Rota que abre a empresa do usuário e segue para a página pedida ou para a home. */
export const TENANT_ACTIVATION_PATH = '/api/tenant';

export const ACCESS_DENIED_PATH = '/acesso-negado';

/** Página que avisa que a empresa escolhida não tem ambiente no Kontal. */
export const NO_ENVIRONMENT_PATH = '/sem-ambiente';

/** Rota que abre a empresa informada em `empresa`, como a escolhida na tela de produtos do auth. */
export const tenantActivationPath = (companyId?: string) =>
    companyId
        ? `${TENANT_ACTIVATION_PATH}?empresa=${encodeURIComponent(companyId)}`
        : TENANT_ACTIVATION_PATH;

export const SESSION_ENDED_PATH = '/sessao-expirada';

/** Página pública que o proxy serve aos robôs de pré-visualização no lugar do login. */
export const LINK_PREVIEW_PATH = '/previa';

/** Cabeçalho em que o proxy informa ao servidor o caminho da página pedida. */
export const REQUEST_PATH_HEADER = 'x-kontal-path';

const withQuery = (path: string, query: Record<string, string | undefined>) => {
    const params = new URLSearchParams(
        Object.entries(query).filter((entry): entry is [string, string] => Boolean(entry[1])),
    ).toString();
    return params ? `${path}?${params}` : path;
};

export const loginPath = (returnTo?: string) => withQuery(LOGIN_PATH, { returnTo });

export const loginToInvitationPath = (token: string) => loginPath(`/convites/${token}`);

export const sessionEndedPath = (returnTo?: string, motivo?: 'recusada') =>
    withQuery(SESSION_ENDED_PATH, { motivo, returnTo });

export const accessErrorPath = (motivo: 'login' | 'indisponivel' | 'saida') =>
    `/erro-de-acesso?motivo=${motivo}`;
