import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { fetchJson } from '@/api/client'
import { toArray, formatDate } from '@/utils/data'
import { Card, Btn, Input, Select, Badge, Spinner, SectionHeader } from '@/components/ui'

function ReportsPage() {
    const [classes, setClasses]       = useState([])
    const [students, setStudents]     = useState([])
    const [selectedClasse, setSelectedClasse] = useState('')
    const [selectedStudent, setSelectedStudent] = useState('')
    const [mode, setMode]             = useState('semaine') // semaine | etudiant | classe
    const [semaine, setSemaine]       = useState('')
    const [annee, setAnnee]           = useState(`${new Date().getFullYear()-1}-${new Date().getFullYear()}`)
    const [semestre, setSemestre]     = useState('')
    const [loading, setLoading]       = useState(false)
    const [result, setResult]         = useState(null)

    useEffect(() => {
        fetchJson('/classes')
            .then(d => setClasses(toArray(d, 'classes')))
            .catch(() => {})
    }, [])

    useEffect(() => {
        if (selectedClasse) {
            fetchJson(`/students?classeId=${selectedClasse}`)
                .then(d => setStudents(toArray(d, 'students')))
                .catch(() => setStudents([]))
        }
    }, [selectedClasse])

    // Calculer la semaine courante au format 2026-W10
    const getCurrentWeek = () => {
        const now  = new Date()
        const year = now.getFullYear()
        const start = new Date(year, 0, 1)
        const week  = Math.ceil(((now - start) / 86400000 + start.getDay() + 1) / 7)
        return `${year}-W${String(week).padStart(2, '0')}`
    }

    const handleSearch = async (e) => {
        e.preventDefault()
        setLoading(true)
        setResult(null)
        try {
            // ✅ Normaliser le format semaine
            const formatSemaine = (s) => {
                if (!s) return s
                const [year, week] = s.split('-W')
                return `${year}-W${week.padStart(2, '0')}`
            }

            let url = ''
            if (mode === 'semaine' && selectedClasse && semaine) {
                url = `/report?classeId=${selectedClasse}&semaine=${formatSemaine(semaine)}`
            } else if (mode === 'etudiant' && selectedStudent) {
                url = `/report?studentId=${selectedStudent}&annee=${annee}`
                if (semestre) url += `&semestre=${semestre}`
            } else if (mode === 'classe' && selectedClasse) {
                url = `/report?classeId=${selectedClasse}&annee=${annee}`
                if (semestre) url += `&semestre=${semestre}`
            }

            if (!url) { toast.error('Paramètres incomplets'); setLoading(false); return }

            const data = await fetchJson(url)
            setResult(data)
        } catch (e) {
            toast.error(e.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Filtres */}
            <Card>
                <SectionHeader title="Rechercher un rapport" />

                {/* Onglets mode */}
                <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: '#F1F5F9', borderRadius: 10, padding: 4 }}>
                    {[
                        { key: 'semaine',  label: 'Par semaine' },
                        { key: 'classe',   label: 'Par classe' },
                        { key: 'etudiant', label: 'Par étudiant' },
                    ].map(tab => (
                        <button key={tab.key} onClick={() => { setMode(tab.key); setResult(null) }}
                            style={{
                                flex: 1, padding: '7px 14px', borderRadius: 8, border: 'none',
                                fontSize: 13, fontWeight: 500, cursor: 'pointer',
                                background: mode === tab.key ? 'white' : 'transparent',
                                color: mode === tab.key ? '#1F4E79' : '#64748B',
                                boxShadow: mode === tab.key ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                                transition: 'all 0.15s', fontFamily: 'inherit',
                            }}>
                            {tab.label}
                        </button>
                    ))}
                </div>

                <form onSubmit={handleSearch} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {/* Classe (toujours si mode != etudiant) */}
                    {mode !== 'etudiant' && (
                        <Select label="Classe" value={selectedClasse} onChange={e => setSelectedClasse(e.target.value)} required>
                            <option value="">Choisir une classe</option>
                            {classes.map(c => <option key={c.classeId} value={c.classeId}>{c.niveau} — {c.filiere}</option>)}
                        </Select>
                    )}

                    {/* Semaine */}
                    {mode === 'semaine' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <label style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>Semaine *</label>
                            <input type="week" value={semaine}
                                onChange={e => setSemaine(e.target.value.replace('W', 'W'))}
                                style={{ border: '1px solid #D1D5DB', borderRadius: 8, padding: '8px 12px', fontSize: 13, fontFamily: 'inherit' }}
                                required />
                            <Btn size="sm" variant="ghost" type="button" onClick={() => setSemaine(getCurrentWeek())}>
                                Semaine actuelle
                            </Btn>
                        </div>
                    )}

                    {/* Étudiant */}
                    {mode === 'etudiant' && (
                        <>
                            <Select label="Classe (pour filtrer)" value={selectedClasse} onChange={e => setSelectedClasse(e.target.value)}>
                                <option value="">Toutes les classes</option>
                                {classes.map(c => <option key={c.classeId} value={c.classeId}>{c.niveau} — {c.filiere}</option>)}
                            </Select>
                            <Select label="Étudiant" value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)} required>
                                <option value="">Choisir un étudiant</option>
                                {students.map(s => <option key={s.studentId} value={s.studentId}>{s.nom} {s.prenom}</option>)}
                            </Select>
                        </>
                    )}

                    {/* Année + Semestre (pour classe et étudiant) */}
                    {mode !== 'semaine' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            <Input label="Année académique" value={annee}
                                onChange={e => setAnnee(e.target.value)}
                                placeholder="ex: 2025-2026" required />
                            <Select label="Semestre (optionnel)" value={semestre} onChange={e => setSemestre(e.target.value)}>
                                <option value="">Tous les semestres</option>
                                <option value="Semestre 1">Semestre 1</option>
                                <option value="Semestre 2">Semestre 2</option>
                            </Select>
                        </div>
                    )}

                    <div style={{ marginTop: 4 }}>
                        <Btn type="submit" disabled={loading}>
                            {loading ? <><Spinner size={14} /> Recherche...</> : '🔍 Rechercher'}
                        </Btn>
                    </div>
                </form>
            </Card>

            {/* Résultats */}
            {result && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                    {/* Stats globales */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                        <StatBox label="Total" value={(result.totalPresents || 0) + (result.totalAbsents || 0)} color="#1F4E79" />
                        <StatBox label="Présents" value={result.totalPresents || 0} color="#0F766E" />
                        <StatBox label="Absents"  value={result.totalAbsents  || 0} color="#DC2626" />
                        <StatBox label="Taux" value={`${result.tauxPresence || 0}%`}
                            color={result.tauxPresence >= 70 ? '#0F766E' : '#DC2626'} />
                    </div>

                    {/* Header résultat + CSV */}
                    <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E2EAF4', padding: '16px 20px',
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                        <div>
                            {result.semaine_label && <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#1A2B4A' }}>{result.semaine_label}</p>}
                            {result.semaine      && !result.semaine_label && <Badge color="blue">{result.semaine}</Badge>}
                            {result.classeId     && <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B' }}>{result.classeId}</p>}
                            {result.studentId    && <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B' }}>{result.studentId}</p>}
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                            {result.csvUrl && (
                                <a href={result.csvUrl} download target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                                    <Btn variant="secondary">⬇ Télécharger CSV</Btn>
                                </a>
                            )}
                        </div>
                    </div>

                    {/* Rapport hebdomadaire — par cours */}
                    {result.cours && result.cours.length > 0 && (
                        <Card>
                            <h3 style={{ margin: '0 0 16px', fontSize: 14, fontWeight: 700, color: '#1A2B4A' }}>
                                Détail par cours ({result.cours.length} cours)
                            </h3>
                            {result.cours.map((c, i) => (
                                <div key={i} style={{ border: '1px solid #E2EAF4', borderRadius: 10, padding: '14px 16px', marginBottom: 10 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                                        <div>
                                            <p style={{ margin: 0, fontWeight: 700, color: '#1A2B4A', fontSize: 14 }}>{c.matiere}</p>
                                            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B' }}>
                                                {formatDate(c.date)} · {c.heure_debut}–{c.heure_fin} · {c.nomProfesseur}
                                            </p>
                                        </div>
                                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                            <Badge color="green">{c.totalPresents} présents</Badge>
                                            <Badge color="red">{c.totalAbsents} absents</Badge>
                                            <Badge color={c.tauxPresence >= 70 ? 'green' : 'red'}>{c.tauxPresence}%</Badge>
                                        </div>
                                    </div>
                                    <PresenceList presences={c.presences || []} />
                                </div>
                            ))}
                        </Card>
                    )}

                    {/* Présences directes */}
                    {result.presences && result.presences.length > 0 && !result.cours && (
                        <Card>
                            <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#1A2B4A' }}>
                                Liste des présences
                            </h3>
                            <PresenceList presences={result.presences} showCours />
                        </Card>
                    )}
                </div>
            )}
        </div>
    )
}

function PresenceList({ presences, showCours = false }) {
    const presents = presences.filter(p => p.status === 'PRESENT')
    const absents  = presences.filter(p => p.status === 'ABSENT')

    return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
                <p style={{ margin: '0 0 6px', fontSize: 11, fontWeight: 600, color: '#0F766E', textTransform: 'uppercase' }}>
                    Présents ({presents.length})
                </p>
                {presents.map((p, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        background: '#F0FDF4', borderRadius: 6, padding: '5px 10px', marginBottom: 4 }}>
                        <span style={{ fontSize: 12, color: '#1A2B4A' }}>{p.nom} {p.prenom}</span>
                        <span style={{ fontSize: 11, color: '#0F766E' }}>{p.similarity}%</span>
                    </div>
                ))}
            </div>
            <div>
                <p style={{ margin: '0 0 6px', fontSize: 11, fontWeight: 600, color: '#DC2626', textTransform: 'uppercase' }}>
                    Absents ({absents.length})
                </p>
                {absents.map((p, i) => (
                    <div key={i} style={{ background: '#FFF5F5', borderRadius: 6, padding: '5px 10px', marginBottom: 4 }}>
                        <span style={{ fontSize: 12, color: '#1A2B4A' }}>{p.nom} {p.prenom}</span>
                        {showCours && p.matiere && (
                            <span style={{ fontSize: 10, color: '#94A3B8', marginLeft: 6 }}>{p.matiere}</span>
                        )}
                    </div>
                ))}
            </div>
        </div>
    )
}

function StatBox({ label, value, color }) {
    return (
        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E2EAF4', padding: '14px 18px' }}>
            <p style={{ margin: 0, fontSize: 11, color: '#64748B', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
            <p style={{ margin: '4px 0 0', fontSize: 26, fontWeight: 700, color }}>{value}</p>
        </div>
    )
}

export default ReportsPage