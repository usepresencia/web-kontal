'use client';
import { cn } from '@/lib/_utils/cn';
import { Building2, Plug, Settings, UserRound, Users } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { PROFILE_TAB_LIST_CLASS, PROFILE_TAB_TRIGGER_CLASS } from '../_utils/profile-tab-styles';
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
        <nav ref={navRef} aria-label="Configurações do perfil" className={PROFILE_TAB_LIST_CLASS}>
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
                    href: '/meu-perfil?secao=integracoes',
                    label: 'Integrações',
                    icon: Plug,
                    active: section === 'integracoes',
                },
                {
                    href: '/meu-perfil?secao=usuarios',
                    label: 'Usuários',
                    icon: Users,
                    active: section === 'usuarios',
                },
                {
                    href: '/meu-perfil?secao=notificacoes',
                    label: 'Configurações',
                    icon: Settings,
                    active: section === 'notificacoes',
                },
            ].map(({ href, label, icon: Icon, active }) => (
                <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                        PROFILE_TAB_TRIGGER_CLASS,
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
