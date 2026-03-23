import { useAuth } from 'react-oidc-context'

function LoginPage() {
    const auth = useAuth()

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #1A3A5C 0%, #1F4E79 60%, #2563A8 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
        }}>
            <div style={{
                background: 'white', borderRadius: 20, padding: '48px 40px',
                width: '100%', maxWidth: 420, textAlign: 'center',
                boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            }}>
                {/* Logo */}
                <div style={{
                    width: 64, height: 64, borderRadius: 16,
                    background: 'linear-gradient(135deg, #1F4E79, #2563A8)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 20px',
                }}>
                    <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                        <circle cx="16" cy="11" r="5" fill="white"/>
                        <path d="M4 28c0-6.6 5.4-12 12-12s12 5.4 12 12" fill="white"/>
                    </svg>
                </div>

                {/* Titre */}
                <p style={{ margin: '0 0 4px', fontSize: 13, color: '#64748B',
                    letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    ESMT
                </p>
                <h1 style={{ margin: '0 0 6px', fontSize: 26, fontWeight: 800, color: '#1A2B4A' }}>
                    Smart Attendance
                </h1>
                <p style={{ margin: '0 0 32px', fontSize: 13, color: '#94A3B8' }}>
                    Gestion des présences par reconnaissance faciale
                </p>

                {/* Bouton connexion */}
                <button
                    onClick={() => auth.signinRedirect()}
                    style={{
                        width: '100%', padding: '14px', borderRadius: 10, border: 'none',
                        background: 'linear-gradient(135deg, #1F4E79, #2563A8)',
                        color: 'white', fontSize: 15, fontWeight: 700,
                        cursor: 'pointer', fontFamily: 'inherit',
                    }}>
                    Se connecter
                </button>

                <p style={{ margin: '20px 0 0', fontSize: 12, color: '#CBD5E1' }}>
                    Accès réservé au personnel ESMT
                </p>
            </div>
        </div>
    )
}

export default LoginPage
