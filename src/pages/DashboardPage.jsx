import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchJson } from '@/api/client'
import { toArray, formatDate } from '@/utils/data'
import { Card, StatCard, Badge, Spinner, Btn } from '@/components/ui'

function DashboardPage() {
    const navigate = useNavigate()
    const [stats, setStats]     = useState({ classes: 0, etudiants: 0, professeurs: 0, cours: 0 })
    const [classes, setClasses] = useState([])
    const [cours, setCours]     = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const loadAll = async () => {
            try {
                const [classesData, profsData, coursData] = await Promise.all([
                    fetchJson('/classes').catch(() => ({ classes: [] })),
                    fetchJson('/professeurs').catch(() => ({ professeurs: [] })),
                    fetchJson('/cours').catch(() => ({ cours: [] })),
                ])
                const classList = toArray(classesData, 'classes')
                const profList  = toArray(profsData, 'professeurs')
                const coursList = toArray(coursData, 'cours')

                // Compter étudiants
                let totalEtu = 0
                for (const cl of classList) {
                    const d = await fetchJson(`/students?classeId=${cl.classeId}`).catch(() => ({ total: 0 }))
                    totalEtu += d.total || 0
                }

                setClasses(classList)
                setCours(coursList.slice(-5).reverse())
                setStats({
                    classes    : classList.length,
                    etudiants  : totalEtu,
                    professeurs: profList.length,
                    cours      : coursList.length,
                })
            } catch (e) {
                console.error(e)
            } finally {
                setLoading(false)
            }
        }
        loadAll()
    }, [])

    if (loading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, gap: 10, color: '#64748B' }}>
                <Spinner size={24} /> Chargement du tableau de bord...
            </div>
        )
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* ── Stats ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                <StatCard label="Classes" value={stats.classes} color="#1F4E79" icon={<BookIcon />} />
                <StatCard label="Étudiants" value={stats.etudiants} color="#0F766E" icon={<UsersIcon />} />
                <StatCard label="Professeurs" value={stats.professeurs} color="#7C3AED" icon={<UserIcon />} />
                <StatCard label="Cours" value={stats.cours} color="#D97706" icon={<CalIcon />} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

                {/* ── Classes ── */}
                <Card>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#1A2B4A' }}>Classes</h3>
                        <Btn size="sm" variant="secondary" onClick={() => navigate('/classes')}>Gérer →</Btn>
                    </div>
                    {classes.length === 0 ? (
                        <p style={{ color: '#94A3B8', fontSize: 13 }}>Aucune classe enregistrée</p>
                    ) : classes.map(cl => (
                        <div key={cl.classeId} style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: '10px 0', borderBottom: '1px solid #F1F5F9',
                        }}>
                            <div>
                                <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#1A2B4A' }}>
                                    {cl.niveau} — {cl.filiere}
                                </p>
                                <p style={{ margin: 0, fontSize: 11, color: '#94A3B8' }}>{cl.classeId}</p>
                            </div>
                            <div style={{ display: 'flex', gap: 6 }}>
                                <Btn size="sm" variant="secondary" onClick={() => navigate(`/classes/${cl.classeId}/students`)}>
                                    Étudiants
                                </Btn>
                                <Btn size="sm" variant="outline" onClick={() => navigate('/cours')}>
                                    Cours
                                </Btn>
                            </div>
                        </div>
                    ))}
                </Card>

                {/* ── Cours récents ── */}
                <Card>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#1A2B4A' }}>Cours récents</h3>
                        <Btn size="sm" variant="secondary" onClick={() => navigate('/cours')}>Voir tout →</Btn>
                    </div>
                    {cours.length === 0 ? (
                        <p style={{ color: '#94A3B8', fontSize: 13 }}>Aucun cours enregistré</p>
                    ) : cours.map(c => (
                        <div key={c.coursId} style={{
                            padding: '10px 0', borderBottom: '1px solid #F1F5F9',
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#1A2B4A' }}>
                                    {c.matiere}
                                </p>
                                <Badge color="blue">{c.semestre}</Badge>
                            </div>
                            <p style={{ margin: '3px 0 0', fontSize: 11, color: '#94A3B8' }}>
                                {formatDate(c.date)} · {c.heure_debut}–{c.heure_fin} · {c.nomProfesseur}
                            </p>
                            <div style={{ marginTop: 6 }}>
                                <Btn size="sm" variant="success"
                                    onClick={() => navigate(`/classes/${c.classeId}/attendance/${c.coursId}`)}>
                                    Prendre présences →
                                </Btn>
                            </div>
                        </div>
                    ))}
                </Card>
            </div>

            {/* ── Actions rapides ── */}
            <Card>
                <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#1A2B4A' }}>Actions rapides</h3>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <Btn onClick={() => navigate('/classes')} icon>
                        <BookIcon2 /> Nouvelle classe
                    </Btn>
                    <Btn onClick={() => navigate('/professeurs')} variant="secondary">
                        <UserIcon2 /> Nouveau professeur
                    </Btn>
                    <Btn onClick={() => navigate('/cours')} variant="secondary">
                        <CalIcon2 /> Nouveau cours
                    </Btn>
                    <Btn onClick={() => navigate('/reports')} variant="outline">
                        <ReportIcon2 /> Voir les rapports
                    </Btn>
                </div>
            </Card>
        </div>
    )
}

function BookIcon()  { return <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="2" y="2" width="14" height="14" rx="2" stroke="#1F4E79" strokeWidth="1.5" fill="none"/><path d="M6 6h6M6 9h6M6 12h4" stroke="#1F4E79" strokeWidth="1.5" strokeLinecap="round"/></svg> }
function UsersIcon() { return <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="7" cy="6" r="2.5" stroke="#0F766E" strokeWidth="1.5" fill="none"/><path d="M1 15c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="#0F766E" strokeWidth="1.5" fill="none" strokeLinecap="round"/><circle cx="13" cy="5" r="2" stroke="#0F766E" strokeWidth="1.5" fill="none"/><path d="M15 14c0-2.2-1.3-4-3-4.7" stroke="#0F766E" strokeWidth="1.5" strokeLinecap="round"/></svg> }
function UserIcon()  { return <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="6" r="3" stroke="#7C3AED" strokeWidth="1.5" fill="none"/><path d="M2 16c0-3.9 3.1-7 7-7s7 3.1 7 7" stroke="#7C3AED" strokeWidth="1.5" fill="none" strokeLinecap="round"/></svg> }
function CalIcon()   { return <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="2" y="4" width="14" height="12" rx="2" stroke="#D97706" strokeWidth="1.5" fill="none"/><path d="M6 2v4M12 2v4M2 8h14" stroke="#D97706" strokeWidth="1.5" strokeLinecap="round"/></svg> }
function BookIcon2()   { return <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="1" width="12" height="12" rx="1.5" stroke="white" strokeWidth="1.5" fill="none"/><path d="M4 5h6M4 8h6" stroke="white" strokeWidth="1.2" strokeLinecap="round"/></svg> }
function UserIcon2()   { return <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="4" r="2.5" stroke="#1F4E79" strokeWidth="1.2" fill="none"/><path d="M1 12c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="#1F4E79" strokeWidth="1.2" fill="none"/></svg> }
function CalIcon2()    { return <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="3" width="12" height="10" rx="1.5" stroke="#1F4E79" strokeWidth="1.2" fill="none"/><path d="M4 1v4M10 1v4M1 6h12" stroke="#1F4E79" strokeWidth="1.2" strokeLinecap="round"/></svg> }
function ReportIcon2() { return <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="2" y="1" width="10" height="12" rx="1.5" stroke="#374151" strokeWidth="1.2" fill="none"/><path d="M4 5h6M4 8h6M4 11h3" stroke="#374151" strokeWidth="1.2" strokeLinecap="round"/></svg> }

export default DashboardPage