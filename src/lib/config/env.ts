import 'server-only';
import { requiredEnv, withoutSlash } from './app-env';

/** Endereço do auth. */
export const authIssuer = (): string => withoutSlash(requiredEnv('AUTH_ISSUER'));

/** URL da api-kontal chamada pelo servidor do Next. */
export const kontalApiUrl = (): string => withoutSlash(requiredEnv('KONTAL_API_URL'));
