// ── Card ──
export function Card({ children, style = {} }) {
    return (
        <div style={{
            background: 'white',
            borderRadius: 12,
            border: '1px solid #E2EAF4',
            padding: '20px 24px',
            ...style
        }}>
            {children}
        </div>
    )
}

// ── Button ──
export function Btn({ children, onClick, type = 'button', variant = 'primary', size = 'md', disabled = false, style = {} }) {
    const base = {
        display: 'inline-flex', alignItems: 'center', gap: 6,
        border: 'none', borderRadius: 8, cursor: disabled ? 'not-allowed' : 'pointer',
        fontWeight: 500, transition: 'all 0.15s', opacity: disabled ? 0.6 : 1,
        fontFamily: 'inherit',
    }
    const sizes = {
        sm: { fontSize: 12, padding: '5px 10px' },
        md: { fontSize: 13, padding: '8px 16px' },
        lg: { fontSize: 14, padding: '10px 20px' },
    }
    const variants = {
        primary: { background: '#1F4E79', color: 'white' },
        secondary: { background: '#EEF4FF', color: '#1F4E79' },
        outline: { background: 'white', color: '#374151', border: '1px solid #D1D5DB' },
        danger: { background: '#FEE2E2', color: '#991B1B' },
        success: { background: '#DCFCE7', color: '#166534' },
        ghost: { background: 'transparent', color: '#64748B' },
    }
    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled}
            style={{ ...base, ...sizes[size], ...variants[variant], ...style }}
        >
            {children}
        </button>
    )
}

// ── Input ──
export function Input({ label, value, onChange, placeholder, type = 'text', required = false, style = {} }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {label && <label style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>{label}{required && ' *'}</label>}
            <input
                type={type}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                required={required}
                style={{
                    border: '1px solid #D1D5DB',
                    borderRadius: 8,
                    padding: '8px 12px',
                    fontSize: 13,
                    color: '#1A2B4A',
                    background: 'white',
                    outline: 'none',
                    fontFamily: 'inherit',
                    ...style
                }}
            />
        </div>
    )
}

// ── Select ──
export function Select({ label, value, onChange, children, required = false }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {label && <label style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>{label}{required && ' *'}</label>}
            <select
                value={value}
                onChange={onChange}
                required={required}
                style={{
                    border: '1px solid #D1D5DB',
                    borderRadius: 8,
                    padding: '8px 12px',
                    fontSize: 13,
                    color: '#1A2B4A',
                    background: 'white',
                    outline: 'none',
                    fontFamily: 'inherit',
                    cursor: 'pointer',
                }}
            >
                {children}
            </select>
        </div>
    )
}

// ── Spinner ──
export function Spinner({ size = 18 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 18 18" fill="none"
            style={{ animation: 'spin 0.8s linear infinite' }}>
            <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
            <circle cx="9" cy="9" r="7" stroke="#D1D5DB" strokeWidth="2"/>
            <path d="M9 2a7 7 0 0 1 7 7" stroke="#1F4E79" strokeWidth="2" strokeLinecap="round"/>
        </svg>
    )
}

// ── Badge ──
export function Badge({ children, color = 'blue' }) {
    const colors = {
        blue:   { background: '#EEF4FF', color: '#1D4ED8' },
        green:  { background: '#DCFCE7', color: '#166534' },
        red:    { background: '#FEE2E2', color: '#991B1B' },
        orange: { background: '#FEF3C7', color: '#92400E' },
        gray:   { background: '#F1F5F9', color: '#475569' },
    }
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center',
            fontSize: 11, fontWeight: 600, padding: '2px 8px',
            borderRadius: 20, ...colors[color]
        }}>
            {children}
        </span>
    )
}

// ── StatCard ──
export function StatCard({ label, value, color = '#1F4E79', icon }) {
    return (
        <div style={{
            background: 'white',
            borderRadius: 12,
            border: '1px solid #E2EAF4',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
        }}>
            {icon && (
                <div style={{
                    width: 40, height: 40,
                    borderRadius: 10,
                    background: `${color}15`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                    {icon}
                </div>
            )}
            <div>
                <div style={{ fontSize: 11, color: '#64748B', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                <div style={{ fontSize: 24, fontWeight: 700, color, lineHeight: 1.2 }}>{value}</div>
            </div>
        </div>
    )
}

// ── Empty state ──
export function Empty({ message = 'Aucun élément trouvé' }) {
    return (
        <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94A3B8' }}>
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" style={{ margin: '0 auto 12px', display: 'block' }}>
                <circle cx="20" cy="20" r="18" stroke="#E2EAF4" strokeWidth="2"/>
                <path d="M13 20h14M20 13v14" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <p style={{ fontSize: 14, margin: 0 }}>{message}</p>
        </div>
    )
}

// ── Modal ──
export function Modal({ open, onClose, title, children, width = 500 }) {
    if (!open) return null
    return (
        <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000, padding: 20,
        }} onClick={onClose}>
            <div style={{
                background: 'white', borderRadius: 16, padding: 28,
                width: '100%', maxWidth: width, maxHeight: '90vh', overflowY: 'auto',
                boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
            }} onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1A2B4A' }}>{title}</h3>
                    <button onClick={onClose} style={{
                        background: '#F1F5F9', border: 'none', borderRadius: 8,
                        width: 30, height: 30, cursor: 'pointer', fontSize: 16, color: '#64748B',
                    }}>✕</button>
                </div>
                {children}
            </div>
        </div>
    )
}

// ── Section Header ──
export function SectionHeader({ title, action }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1A2B4A' }}>{title}</h2>
            {action}
        </div>
    )
}

// ── Table ──
export function Table({ headers, rows, emptyMessage }) {
    return (
        <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                    <tr style={{ background: '#F8FAFF' }}>
                        {headers.map((h, i) => (
                            <th key={i} style={{
                                padding: '10px 14px', textAlign: 'left',
                                fontSize: 11, fontWeight: 600, color: '#64748B',
                                textTransform: 'uppercase', letterSpacing: '0.05em',
                                borderBottom: '1px solid #E2EAF4',
                            }}>{h}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.length === 0 ? (
                        <tr>
                            <td colSpan={headers.length} style={{ padding: '32px', textAlign: 'center', color: '#94A3B8' }}>
                                {emptyMessage || 'Aucun élément'}
                            </td>
                        </tr>
                    ) : rows.map((row, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid #F1F5F9' }}
                            onMouseEnter={e => e.currentTarget.style.background = '#F8FAFF'}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                            {row.map((cell, j) => (
                                <td key={j} style={{ padding: '10px 14px', color: '#374151' }}>{cell}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}