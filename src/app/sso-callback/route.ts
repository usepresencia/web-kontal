import { LOGIN_PATH } from '@/lib/auth/paths';
import { appUrl } from '@/lib/config/app-env';

/** Entrada antiga do web-presencia: leva ao login, descartando o fragmento recebido. */
export function GET() {
    return new Response(null, {
        status: 303,
        headers: { location: `${appUrl()}${LOGIN_PATH}#` },
    });
}
