import { redirect } from 'next/navigation';

export default function NotificationsPage() {
    redirect('/meu-perfil?secao=notificacoes');
}
