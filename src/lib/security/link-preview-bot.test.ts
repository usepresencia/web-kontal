import { describe, expect, it } from 'vitest';
import { isLinkPreviewBot } from './link-preview-bot';

describe('isLinkPreviewBot', () => {
    it.each([
        'WhatsApp/2.23.20.0 A',
        'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
        'Mozilla/5.0 (compatible; Twitterbot/1.0)',
        'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
        'TelegramBot (like TwitterBot)',
        'LinkedInBot/1.0 (compatible; Mozilla/5.0)',
        'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
    ])('reconhece %s', userAgent => {
        expect(isLinkPreviewBot(userAgent)).toBe(true);
    });

    it.each([
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0 Safari/537.36',
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
        '',
        null,
    ])('não reconhece o navegador %j', userAgent => {
        expect(isLinkPreviewBot(userAgent)).toBe(false);
    });
});
