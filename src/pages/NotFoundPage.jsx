import { useNavigate } from 'react-router-dom'
import { Btn } from '@/components/ui'

function NotFoundPage() {
    const navigate = useNavigate()
    return (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <p style={{ fontSize: 64, margin: '0 0 16px', fontWeight: 700, color: '#E2EAF4' }}>404</p>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1A2B4A', margin: '0 0 8px' }}>Page introuvable</h2>
            <p style={{ color: '#64748B', fontSize: 14, margin: '0 0 24px' }}>La route demandée n'existe pas.</p>
            <Btn onClick={() => navigate('/')}>Retour au tableau de bord</Btn>
        </div>
    )
}

export default NotFoundPage