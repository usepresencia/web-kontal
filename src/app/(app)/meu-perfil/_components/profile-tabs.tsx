'use client';
import { cn } from '@/lib/_utils/cn';
import { Bell, Building2, UserRound, Users } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { WhatsAppIcon } from './whatsapp-icon';

export function ProfileTabs({ section }: { section: string }) {
    const navRef = useRef<HTMLElement>(null);
    useEffect(() => {
        const nav = navRef.current;
        const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
        if (nav && active && nav.scrollWidth > nav.clientWidth) {
            nav.scrollLeft = Math.max(
                0,
                active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2,
            );
        }
    }, [section]);
    return (
        <nav
            ref={navRef}
            aria-label="Configurações do perfil"
            className="bg-card scrollbar-hidden relative inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1.5 shadow-sm"
        >
            {[
                {
                    href: '/meu-perfil',
                    label: 'Empresa',
                    icon: Building2,
                    active: section === 'empresa',
                },
                {
                    href: '/meu-perfil?secao=dados-pessoais',
                    label: 'Dados pessoais',
                    icon: UserRound,
                    active: section === 'dados-pessoais',
                },
                {
                    href: '/meu-perfil?secao=whatsapp',
                    label: 'WhatsApp',
                    icon: WhatsAppIcon,
                    active: section === 'whatsapp',
                },
                {
                    href: '/meu-perfil?secao=usuarios',
                    label: 'Usuários',
                    icon: Users,
                    active: section === 'usuarios',
                },
                {
                    href: '/meu-perfil?secao=notificacoes',
                    label: 'Notificações',
                    icon: Bell,
                    active: section === 'notificacoes',
                },
            ].map(({ href, label, icon: Icon, active }) => (
                <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                        'focus-visible:ring-ring flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-none sm:px-5 sm:text-sm',
                        active
                            ? 'bg-primary text-card'
                            : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    <Icon
                        className={cn('size-4 shrink-0', active && 'text-accent')}
                        aria-hidden="true"
                    />
                    {label}
                </Link>
            ))}
        </nav>
    );
}
