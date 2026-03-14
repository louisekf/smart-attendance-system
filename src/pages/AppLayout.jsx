import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'

const NAV_ITEMS = [
    { to: '/',            label: 'Tableau de bord', icon: GridIcon },
    { to: '/classes',     label: 'Classes',          icon: BookIcon },
    { to: '/professeurs', label: 'Professeurs',      icon: UserIcon },
    { to: '/cours',       label: 'Cours',            icon: CalendarIcon },
    { to: '/reports',     label: 'Rapports',         icon: ReportIcon },
]

function AppLayout({ children }) {
    const [sidebarOpen, setSidebarOpen] = useState(true)
    const location = useLocation()

    const currentPage = NAV_ITEMS.find(item =>
        item.to === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(item.to)
    )?.label || 'Smart Attendance'

    return (
        <div style={styles.root}>

            {/* ── Navbar top ── */}
            <nav style={styles.navbar}>
                <div style={styles.navbarLeft}>
                    {/* Logo ESMT */}
                    <div style={styles.navbarLogo}>
                        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                            <rect width="28" height="28" rx="6" fill="white"/>
                            <text x="14" y="20" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1F4E79" fontFamily="Arial">E</text>
                        </svg>
                        <div style={styles.navbarLogoText}>
                            <span style={styles.navbarSchool}>ESMT</span>
                            <span style={styles.navbarSchoolSub}>École Supérieure Multinationale des Télécommunications</span>
                        </div>
                    </div>

                    {/* Séparateur */}
                    <div style={styles.navbarDivider} />

                    {/* Nom de l'app */}
                    <div style={styles.navbarApp}>
                        <div style={styles.navbarAppIcon}>
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <circle cx="8" cy="5" r="3" fill="white"/>
                                <path d="M1 15c0-3.9 3.1-7 7-7s7 3.1 7 7" fill="white"/>
                            </svg>
                        </div>
                        <div>
                            <span style={styles.navbarAppName}>Smart Attendance</span>
                            <span style={styles.navbarAppSub}>Gestion des présences par reconnaissance faciale</span>
                        </div>
                    </div>
                </div>

                <div style={styles.navbarRight}>
                    <div style={styles.navbarYear}>
                        <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>Année académique</span>
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'white' }}>2025 — 2026</span>
                    </div>
                    <div style={styles.navbarStatus}>
                        <span style={styles.statusDotNav} />
                        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>Système actif</span>
                    </div>
                </div>
            </nav>

            {/* ── Body (sidebar + content) ── */}
            <div style={styles.body}>

            {/* ── Sidebar ── */}
            <aside style={{ ...styles.sidebar, width: sidebarOpen ? 240 : 64 }}>
                {/* Logo sidebar */}
                <div style={styles.logoArea}>
                    <div style={styles.logoIcon}>
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                            <path d="M2 8h14M9 2v14" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                            <rect x="1" y="1" width="16" height="16" rx="3" stroke="white" strokeWidth="1.2" fill="none" opacity="0.4"/>
                        </svg>
                    </div>
                    {sidebarOpen && (
                        <div style={styles.logoText}>
                            <span style={styles.logoTitle}>Navigation</span>
                            <span style={styles.logoSub}>Smart Attendance</span>
                        </div>
                    )}
                    <button style={styles.toggleBtn} onClick={() => setSidebarOpen(!sidebarOpen)}>
                        {sidebarOpen ? <ChevronLeft /> : <ChevronRight />}
                    </button>
                </div>

                {/* Nav */}
                <nav style={styles.nav}>
                    {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={to === '/'}
                            style={({ isActive }) => ({
                                ...styles.navItem,
                                ...(isActive ? styles.navItemActive : {}),
                                justifyContent: sidebarOpen ? 'flex-start' : 'center',
                            })}
                        >
                            <Icon size={18} />
                            {sidebarOpen && <span style={styles.navLabel}>{label}</span>}
                        </NavLink>
                    ))}
                </nav>

                {/* Footer sidebar */}
                <div style={styles.sidebarFooter}>
                    {sidebarOpen && (
                        <div style={styles.sidebarFooterText}>
                            <span style={{ fontSize: 11, opacity: 0.6 }}>ESMT — 2025-2026</span>
                        </div>
                    )}
                </div>
            </aside>

            {/* ── Main ── */}
            <div style={styles.main}>
                {/* Topbar */}
                <header style={styles.topbar}>
                    <div>
                        <h1 style={styles.pageTitle}>{currentPage}</h1>
                        <p style={styles.pageSub}>
                            {location.pathname === '/'
                                ? 'Vue d\'ensemble de votre système'
                                : 'Gestion des présences par reconnaissance faciale'}
                        </p>
                    </div>
                    <div style={styles.topbarRight}>
                        <div style={styles.statusBadge}>
                            <span style={styles.statusDot} />
                            Système actif
                        </div>
                    </div>
                </header>

                {/* Content */}
                <main style={styles.content}>
                    {children}
                </main>
            </div>

            </div>  {/* end body */}
            <Toaster position="top-right" richColors />
        </div>
    )
}

// ── Styles ──
const styles = {
    root: {
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        background: '#F0F4F8',
        fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
    },
    navbar: {
        background: 'linear-gradient(135deg, #1A3A5C 0%, #1F4E79 60%, #2563A8 100%)',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        padding: '0 24px',
        height: 58,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
        zIndex: 20,
        position: 'sticky',
        top: 0,
    },
    navbarLeft: {
        display: 'flex',
        alignItems: 'center',
        gap: 16,
    },
    navbarLogo: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
    },
    navbarLogoText: {
        display: 'flex',
        flexDirection: 'column',
    },
    navbarSchool: {
        fontSize: 15,
        fontWeight: 800,
        color: 'white',
        letterSpacing: '0.05em',
        lineHeight: 1.1,
    },
    navbarSchoolSub: {
        fontSize: 9,
        color: 'rgba(255,255,255,0.55)',
        lineHeight: 1.2,
        maxWidth: 180,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
    },
    navbarDivider: {
        width: 1,
        height: 32,
        background: 'rgba(255,255,255,0.2)',
    },
    navbarApp: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
    },
    navbarAppIcon: {
        width: 34,
        height: 34,
        background: 'rgba(255,255,255,0.15)',
        borderRadius: 8,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    navbarAppName: {
        fontSize: 14,
        fontWeight: 700,
        color: 'white',
        display: 'block',
        lineHeight: 1.2,
    },
    navbarAppSub: {
        fontSize: 10,
        color: 'rgba(255,255,255,0.55)',
        display: 'block',
        lineHeight: 1.2,
    },
    navbarRight: {
        display: 'flex',
        alignItems: 'center',
        gap: 20,
    },
    navbarYear: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
    },
    navbarStatus: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        background: 'rgba(255,255,255,0.1)',
        padding: '5px 12px',
        borderRadius: 20,
        border: '1px solid rgba(255,255,255,0.15)',
    },
    statusDotNav: {
        width: 6,
        height: 6,
        borderRadius: '50%',
        background: '#4ADE80',
    },
    body: {
        display: 'flex',
        flex: 1,
        minHeight: 0,
    },
    sidebar: {
        background: '#1F4E79',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.25s ease',
        flexShrink: 0,
        position: 'sticky',
        top: 58,
        height: 'calc(100vh - 58px)',
        overflow: 'hidden',
    },
    logoArea: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '16px 14px 14px',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
    },
    logoIcon: {
        width: 36,
        height: 36,
        background: 'rgba(255,255,255,0.15)',
        borderRadius: 10,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    logoText: {
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        overflow: 'hidden',
    },
    logoTitle: {
        color: 'white',
        fontSize: 13,
        fontWeight: 600,
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
    },
    logoSub: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 10,
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
    },
    toggleBtn: {
        background: 'rgba(255,255,255,0.1)',
        border: 'none',
        borderRadius: 6,
        color: 'rgba(255,255,255,0.7)',
        cursor: 'pointer',
        padding: '4px 5px',
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
    },
    nav: {
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        padding: '12px 8px',
        flex: 1,
    },
    navItem: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '9px 10px',
        borderRadius: 8,
        color: 'rgba(255,255,255,0.65)',
        textDecoration: 'none',
        fontSize: 13.5,
        fontWeight: 500,
        transition: 'all 0.15s',
    },
    navItemActive: {
        background: 'rgba(255,255,255,0.15)',
        color: 'white',
    },
    navLabel: {
        whiteSpace: 'nowrap',
        overflow: 'hidden',
    },
    sidebarFooter: {
        padding: '12px 14px',
        borderTop: '1px solid rgba(255,255,255,0.1)',
    },
    sidebarFooterText: {
        color: 'rgba(255,255,255,0.5)',
    },
    main: {
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
    },
    topbar: {
        background: 'white',
        borderBottom: '1px solid #E2EAF4',
        padding: '14px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
    },
    pageTitle: {
        fontSize: 18,
        fontWeight: 700,
        color: '#1A2B4A',
        margin: 0,
    },
    pageSub: {
        fontSize: 12,
        color: '#64748B',
        margin: '2px 0 0',
    },
    topbarRight: {
        display: 'flex',
        alignItems: 'center',
        gap: 12,
    },
    statusBadge: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        background: '#DCFCE7',
        color: '#166534',
        fontSize: 12,
        fontWeight: 500,
        padding: '5px 12px',
        borderRadius: 20,
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: '50%',
        background: '#16A34A',
    },
    content: {
        padding: '24px 28px',
        flex: 1,
    },
}

// ── Icons ──
function GridIcon({ size = 18 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
            <rect x="1" y="1" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.9"/>
            <rect x="11" y="1" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.6"/>
            <rect x="1" y="11" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.6"/>
            <rect x="11" y="11" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.6"/>
        </svg>
    )
}

function BookIcon({ size = 18 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
            <rect x="2" y="2" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
            <path d="M6 6h6M6 9h6M6 12h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
    )
}

function UserIcon({ size = 18 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
            <circle cx="9" cy="6" r="3" stroke="currentColor" strokeWidth="1.5" fill="none"/>
            <path d="M2 16c0-3.9 3.1-7 7-7s7 3.1 7 7" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        </svg>
    )
}

function CalendarIcon({ size = 18 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
            <rect x="2" y="4" width="14" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
            <path d="M6 2v4M12 2v4M2 8h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
    )
}

function ReportIcon({ size = 18 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
            <rect x="3" y="1" width="12" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
            <path d="M6 6h6M6 9h6M6 12h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
    )
}

function ChevronLeft() {
    return (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M9 3L5 7l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
    )
}

function ChevronRight() {
    return (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
    )
}

export default AppLayout