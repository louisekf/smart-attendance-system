import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from 'react-oidc-context'
import { fetchJson } from '@/api/client'
import { toArray, formatDate } from '@/utils/data'

function DashboardPage() {
    const navigate = useNavigate()
    const auth     = useAuth()
    const groups   = auth.user?.profile?.['cognito:groups'] || []
    const isAdmin  = groups.includes('Admins')

    return isAdmin ? <DashboardAdmin navigate={navigate} /> : <DashboardSurveillant navigate={navigate} />
}

// ── Dashboard Administrateur ──
function DashboardAdmin({ navigate }) {
    const [stats, setStats]     = useState({ classes: 0, etudiants: 0, professeurs: 0, cours: 0 })
    const [classes, setClasses] = useState([])
    const [cours, setCours]     = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const load = async () => {
            try {
                const [classesData, profsData, coursData] = await Promise.all([
                    fetchJson('/classes').catch(() => ({ classes: [] })),
                    fetchJson('/professeurs').catch(() => ({ professeurs: [] })),
                    fetchJson('/cours').catch(() => ({ cours: [] })),
                ])
                const classList = toArray(classesData, 'classes')
                const profList  = toArray(profsData, 'professeurs')
                const coursList = toArray(coursData, 'cours')

                let totalEtu = 0
                for (const cl of classList) {
                    const d = await fetchJson(`/students?classeId=${cl.classeId}`).catch(() => ({ total: 0 }))
                    totalEtu += d.total || 0
                }

                setClasses(classList)
                setCours(coursList.slice(-4).reverse())
                setStats({ classes: classList.length, etudiants: totalEtu, professeurs: profList.length, cours: coursList.length })
            } catch (e) {
                console.error(e)
            } finally {
                setLoading(false)
            }
        }
        load()
    }, [])

    if (loading) return <div style={{ color: '#64748B', fontSize: 14, padding: 40 }}>Chargement...</div>

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                <StatCard label="Classes"     value={stats.classes}     color="#1F4E79" onClick={() => navigate('/classes')} />
                <StatCard label="Étudiants"   value={stats.etudiants}   color="#0F766E" onClick={() => navigate('/classes')} />
                <StatCard label="Professeurs" value={stats.professeurs} color="#7C3AED" onClick={() => navigate('/professeurs')} />
                <StatCard label="Cours"       value={stats.cours}       color="#D97706" onClick={() => navigate('/cours')} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                {/* Classes */}
                <Card title="Classes" action={<SmallBtn onClick={() => navigate('/classes')}>Gérer →</SmallBtn>}>
                    {classes.length === 0 ? (
                        <p style={emptyStyle}>Aucune classe enregistrée</p>
                    ) : classes.map(cl => (
                        <div key={cl.classeId} style={rowStyle}>
                            <div>
                                <p style={rowTitle}>{cl.niveau} — {cl.filiere}</p>
                                <p style={rowSub}>{cl.classeId}</p>
                            </div>
                            <div style={{ display: 'flex', gap: 6 }}>
                                <SmallBtn onClick={() => navigate(`/classes/${cl.classeId}/students`)}>Étudiants</SmallBtn>
                                <SmallBtn variant="outline" onClick={() => navigate('/cours')}>Cours</SmallBtn>
                            </div>
                        </div>
                    ))}
                </Card>

                {/* Cours récents */}
                <Card title="Cours récents" action={<SmallBtn onClick={() => navigate('/cours')}>Voir tout →</SmallBtn>}>
                    {cours.length === 0 ? (
                        <p style={emptyStyle}>Aucun cours enregistré</p>
                    ) : cours.map(c => (
                        <div key={c.coursId} style={rowStyle}>
                            <div>
                                <p style={rowTitle}>{c.matiere}</p>
                                <p style={rowSub}>{formatDate(c.date)} · {c.heure_debut}–{c.heure_fin} · {c.nomProfesseur}</p>
                            </div>
                            <span style={semBadge(c.semestre)}>{c.semestre}</span>
                        </div>
                    ))}
                </Card>
            </div>

            {/* Actions rapides */}
            <Card title="Actions rapides">
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <ActionBtn onClick={() => navigate('/classes')}     label="Nouvelle classe" />
                    <ActionBtn onClick={() => navigate('/professeurs')} label="Nouveau professeur" variant="secondary" />
                    <ActionBtn onClick={() => navigate('/cours')}       label="Nouveau cours" variant="secondary" />
                    <ActionBtn onClick={() => navigate('/reports')}     label="Voir les rapports" variant="outline" />
                </div>
            </Card>
        </div>
    )
}

// ── Dashboard Surveillant ──
function DashboardSurveillant({ navigate }) {
    const [cours, setCours]               = useState([])
    const [coursAvecListe, setCoursAvecListe] = useState({})
    const [loading, setLoading]           = useState(true)

    useEffect(() => {
        const load = async () => {
            try {
                const data      = await fetchJson('/cours')
                const coursList = toArray(data, 'cours')
                setCours(coursList)

                // Vérifier quels cours ont déjà une liste
                const result = {}
                await Promise.all(
                    coursList.map(async (c) => {
                        try {
                            const r = await fetchJson(`/report?coursId=${c.coursId}`)
                            result[c.coursId] = (r?.total || 0) > 0
                        } catch {
                            result[c.coursId] = false
                        }
                    })
                )
                setCoursAvecListe(result)
            } catch (e) {
                console.error(e)
            } finally {
                setLoading(false)
            }
        }
        load()
    }, [])

    if (loading) return <div style={{ color: '#64748B', fontSize: 14, padding: 40 }}>Chargement...</div>

    const coursEnAttente = cours.filter(c => !coursAvecListe[c.coursId])
    const coursFaits     = cours.filter(c =>  coursAvecListe[c.coursId])

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Stats surveillant */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
                <StatCard label="Total cours"      value={cours.length}          color="#1F4E79" />
                <StatCard label="Listes en attente" value={coursEnAttente.length} color="#D97706" />
                <StatCard label="Listes générées"  value={coursFaits.length}     color="#0F766E" />
            </div>

            {/* Cours en attente */}
            <Card title={`Cours sans liste de présences (${coursEnAttente.length})`}
                action={<SmallBtn onClick={() => navigate('/presences')}>Tout voir →</SmallBtn>}>
                {coursEnAttente.length === 0 ? (
                    <p style={emptyStyle}>✅ Toutes les listes ont été générées !</p>
                ) : coursEnAttente.slice(0, 5).map(c => (
                    <div key={c.coursId} style={rowStyle}>
                        <div>
                            <p style={rowTitle}>{c.matiere}</p>
                            <p style={rowSub}>{formatDate(c.date)} · {c.heure_debut}–{c.heure_fin} · {c.nomProfesseur}</p>
                        </div>
                        <button
                            onClick={() => navigate(`/presences/${c.classeId}/${c.coursId}`)}
                            style={{
                                padding: '5px 12px', borderRadius: 6, border: 'none',
                                background: '#DCFCE7', color: '#166534',
                                cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'inherit',
                            }}>
                            Prendre présences →
                        </button>
                    </div>
                ))}
            </Card>

            {/* Cours déjà traités */}
            {coursFaits.length > 0 && (
                <Card title={`Listes déjà générées (${coursFaits.length})`}>
                    {coursFaits.slice(0, 3).map(c => (
                        <div key={c.coursId} style={rowStyle}>
                            <div>
                                <p style={rowTitle}>{c.matiere}</p>
                                <p style={rowSub}>{formatDate(c.date)} · {c.heure_debut}–{c.heure_fin}</p>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px',
                                    borderRadius: 20, background: '#DCFCE7', color: '#166534' }}>
                                    ✅ Générée
                                </span>
                                <button
                                    onClick={() => navigate(`/presences/${c.classeId}/${c.coursId}`)}
                                    style={{
                                        padding: '4px 10px', borderRadius: 6, border: '1px solid #D1D5DB',
                                        background: 'white', color: '#374151',
                                        cursor: 'pointer', fontSize: 11, fontFamily: 'inherit',
                                    }}>
                                    Voir
                                </button>
                            </div>
                        </div>
                    ))}
                </Card>
            )}

            {/* Action principale */}
            <Card title="Action principale">
                <button
                    onClick={() => navigate('/presences')}
                    style={{
                        width: '100%', padding: '14px', borderRadius: 10, border: 'none',
                        background: 'linear-gradient(135deg, #1F4E79, #2563A8)',
                        color: 'white', fontSize: 15, fontWeight: 700,
                        cursor: 'pointer', fontFamily: 'inherit',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                    }}>
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                        <rect x="1" y="5" width="18" height="13" rx="2" stroke="white" strokeWidth="1.5" fill="none"/>
                        <circle cx="10" cy="12" r="3.5" stroke="white" strokeWidth="1.5" fill="none"/>
                        <path d="M7 5l1.5-2h3L13 5" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                    Prendre les présences
                </button>
            </Card>
        </div>
    )
}

// ── Composants partagés ──
function Card({ title, action, children }) {
    return (
        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E2EAF4', padding: '20px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#1A2B4A' }}>{title}</h3>
                {action}
            </div>
            {children}
        </div>
    )
}

function StatCard({ label, value, color, onClick }) {
    return (
        <div onClick={onClick} style={{
            background: 'white', borderRadius: 12, border: '1px solid #E2EAF4',
            padding: '16px 20px', cursor: onClick ? 'pointer' : 'default',
            display: 'flex', alignItems: 'center', gap: 14,
        }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: `${color}15`,
                display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: 16, height: 16, borderRadius: '50%', background: color }} />
            </div>
            <div>
                <div style={{ fontSize: 11, color: '#64748B', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                <div style={{ fontSize: 24, fontWeight: 700, color, lineHeight: 1.2 }}>{value}</div>
            </div>
        </div>
    )
}

function SmallBtn({ children, onClick, variant = 'primary' }) {
    const s = variant === 'primary'
        ? { background: '#EEF4FF', color: '#1F4E79', border: 'none' }
        : { background: 'white', color: '#374151', border: '1px solid #D1D5DB' }
    return (
        <button onClick={onClick} style={{
            ...s, padding: '5px 10px', borderRadius: 6,
            cursor: 'pointer', fontSize: 12, fontFamily: 'inherit', fontWeight: 500,
        }}>{children}</button>
    )
}

function ActionBtn({ label, onClick, variant = 'primary' }) {
    const s = variant === 'primary'
        ? { background: '#1F4E79', color: 'white', border: 'none' }
        : variant === 'secondary'
        ? { background: '#EEF4FF', color: '#1F4E79', border: 'none' }
        : { background: 'white', color: '#374151', border: '1px solid #D1D5DB' }
    return (
        <button onClick={onClick} style={{
            ...s, padding: '8px 16px', borderRadius: 8,
            cursor: 'pointer', fontSize: 13, fontFamily: 'inherit', fontWeight: 500,
        }}>{label}</button>
    )
}

const rowStyle  = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #F1F5F9' }
const rowTitle  = { margin: 0, fontSize: 13, fontWeight: 600, color: '#1A2B4A' }
const rowSub    = { margin: '2px 0 0', fontSize: 11, color: '#94A3B8' }
const emptyStyle = { color: '#94A3B8', fontSize: 13, margin: 0 }
const semBadge  = (s) => ({
    fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
    background: s === 'Semestre 1' ? '#EEF4FF' : '#FEF3C7',
    color: s === 'Semestre 1' ? '#1D4ED8' : '#92400E',
})

export default DashboardPage;