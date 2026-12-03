const LINK_PREVIEW_BOTS =
    /WhatsApp|facebookexternalhit|Facebot|Twitterbot|Slackbot|TelegramBot|LinkedInBot|Discordbot|Applebot|SkypeUriPreview/i;

/** Indica se o `User-Agent` é de um robô que monta a pré-visualização de um link. */
export function isLinkPreviewBot(userAgent: string | null): boolean {
    return userAgent !== null && LINK_PREVIEW_BOTS.test(userAgent);
}
