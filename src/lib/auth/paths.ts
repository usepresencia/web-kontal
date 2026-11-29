export const LOGIN_PATH = '/api/auth/login';

export const ACCESS_DENIED_PATH = '/acesso-negado';

export const SESSION_ENDED_PATH = '/sessao-expirada';

export const accessErrorPath = (motivo: 'login' | 'indisponivel') =>
    `/erro-de-acesso?motivo=${motivo}`;
