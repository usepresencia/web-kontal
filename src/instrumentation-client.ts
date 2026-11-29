import { patchStyleNonce } from '@/lib/security/csp';
import { z } from 'zod';

z.config({ jitless: true });

const script = document.querySelector<HTMLScriptElement>('script[nonce]');
const nonce = script?.nonce || script?.getAttribute('nonce');
if (nonce) patchStyleNonce(nonce, Document);
