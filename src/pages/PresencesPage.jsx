import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { fetchJson } from '@/api/client'
import { toArray, formatDate } from '@/utils/data'

function PresencesPage() {
    const navigate = useNavigate()
    const [cours, setCours]                   = useState([])
    const [classes, setClasses]               = useState([])
    const [loading, setLoading]               = useState(true)
    const [coursAvecListe, setCoursAvecListe] = useState({})
    const [filterClasse, setFilterClasse]     = useState('')
    const [filterStatut, setFilterStatut]     = useState('tous')

    const inputStyle = {
        border: '1px solid #D1D5DB', borderRadius: 8,
        padding: '7px 12px', fontSize: 13, color: '#1A2B4A',
        background: 'white', fontFamily: 'inherit', outline: 'none',
    }

    const load = async () => {
        setLoading(true)
        try {
            const url = filterClasse ? `/cours?classeId=${filterClasse}` : '/cours'
            const [coursData, classesData] = await Promise.all([
                fetchJson(url),
                fetchJson('/classes'),
            ])
            const coursList = toArray(coursData, 'cours')
            setCours(coursList)
            setClasses(toArray(classesData, 'classes'))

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
            toast.error('Impossible de charger les cours')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { load() }, [filterClasse])

    // Filtrer selon le statut
    const coursFiltres = cours.filter(c => {
        if (filterStatut === 'attente') return !coursAvecListe[c.coursId]
        if (filterStatut === 'fait')    return  coursAvecListe[c.coursId]
        return true
    })

    const nbAttente = cours.filter(c => !coursAvecListe[c.coursId]).length
    const nbFait    = cours.filter(c =>  coursAvecListe[c.coursId]).length
    const getClasseLabel = (classeId) => {
        const cl = classes.find(c => c.classeId === classeId)
        return cl ? `${cl.niveau} — ${cl.filiere}` : classeId
    }
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
                <div style={statStyle('#1F4E79')}>
                    <p style={statLabel}>Total cours</p>
                    <p style={{ ...statValue, color: '#1F4E79' }}>{cours.length}</p>
                </div>
                <div style={statStyle('#D97706')} onClick={() => setFilterStatut('attente')}>
                    <p style={statLabel}>En attente</p>
                    <p style={{ ...statValue, color: '#D97706' }}>{nbAttente}</p>
                </div>
                <div style={statStyle('#0F766E')} onClick={() => setFilterStatut('fait')}>
                    <p style={statLabel}>Listes générées</p>
                    <p style={{ ...statValue, color: '#0F766E' }}>{nbFait}</p>
                </div>
            </div>

            {/* Filtres + liste */}
            <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E2EAF4', padding: '20px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                    <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1A2B4A' }}>
                        Cours ({coursFiltres.length})
                    </h2>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {/* Filtre classe */}
                        <select value={filterClasse} onChange={e => setFilterClasse(e.target.value)} style={inputStyle}>
                            <option value="">Toutes les classes</option>
                            {classes.map(c => <option key={c.classeId} value={c.classeId}>{c.niveau} — {c.filiere}</option>)}
                        </select>

                        {/* Filtre statut */}
                        <div style={{ display: 'flex', background: '#F1F5F9', borderRadius: 8, padding: 3, gap: 2 }}>
                            {[
                                { key: 'tous',    label: 'Tous' },
                                { key: 'attente', label: '⏳ En attente' },
                                { key: 'fait',    label: '✅ Générées' },
                            ].map(tab => (
                                <button key={tab.key} onClick={() => setFilterStatut(tab.key)} style={{
                                    padding: '5px 12px', borderRadius: 6, border: 'none',
                                    background: filterStatut === tab.key ? 'white' : 'transparent',
                                    color: filterStatut === tab.key ? '#1F4E79' : '#64748B',
                                    fontSize: 12, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit',
                                    boxShadow: filterStatut === tab.key ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                                }}>{tab.label}</button>
                            ))}
                        </div>

                        <button onClick={load} style={{
                            ...inputStyle, background: 'white', cursor: 'pointer',
                        }}>Actualiser</button>
                    </div>
                </div>

                {loading ? (
                    <p style={{ color: '#64748B', fontSize: 13 }}>Chargement des cours...</p>
                ) : coursFiltres.length === 0 ? (
                    <p style={{ color: '#94A3B8', fontSize: 13, textAlign: 'center', padding: '32px 0' }}>
                        Aucun cours trouvé.
                    </p>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {coursFiltres.map(c => {
                            const aListe = coursAvecListe[c.coursId]
                            return (
                                <div key={c.coursId} style={{
                                    border: `1px solid ${aListe ? '#86EFAC' : '#E2EAF4'}`,
                                    borderRadius: 10,
                                    background: aListe ? '#F0FDF4' : 'white',
                                    padding: '14px 16px',
                                    display: 'flex', alignItems: 'center',
                                    justifyContent: 'space-between', flexWrap: 'wrap', gap: 10,
                                }}>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#1A2B4A' }}>
                                                {c.matiere}
                                            </p>
                                            <span style={{
                                                fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 20,
                                                background: c.semestre === 'Semestre 1' ? '#EEF4FF' : '#FEF3C7',
                                                color: c.semestre === 'Semestre 1' ? '#1D4ED8' : '#92400E',
                                            }}>{c.semestre}</span>
                                            <span style={{
                                                fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 20,
                                                background: aListe ? '#DCFCE7' : '#FEF3C7',
                                                color: aListe ? '#166534' : '#92400E',
                                            }}>
                                                {aListe ? '✅ Liste générée' : '⏳ En attente'}
                                            </span>
                                        </div>
                                        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                                            <InfoChip label="Classe" value={getClasseLabel(c.classeId)} />
                                            <InfoChip label="Professeur" value={c.nomProfesseur} />
                                            <InfoChip label="Date"       value={formatDate(c.date)} />
                                            <InfoChip label="Horaire"    value={`${c.heure_debut} – ${c.heure_fin}`} />
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => navigate(`/presences/${c.classeId}/${c.coursId}`)}
                                        style={{
                                            padding: '8px 16px', borderRadius: 8, border: 'none',
                                            background: aListe ? '#EEF4FF' : '#1F4E79',
                                            color: aListe ? '#1D4ED8' : 'white',
                                            cursor: 'pointer', fontSize: 13, fontWeight: 600,
                                            fontFamily: 'inherit',
                                        }}>
                                        {aListe ? 'Voir résultats' : 'Prendre présences →'}
                                    </button>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    )
}

function InfoChip({ label, value }) {
    return (
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <span style={{ fontSize: 10, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>{value || '—'}</span>
        </div>
    )
}

const statStyle = (color) => ({
    background: 'white', borderRadius: 12, border: '1px solid #E2EAF4',
    padding: '16px 20px', cursor: 'pointer',
    borderLeft: `4px solid ${color}`,
})
const statLabel = { margin: 0, fontSize: 11, color: '#64748B', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }
const statValue = { margin: '4px 0 0', fontSize: 28, fontWeight: 700 }

export default PresencesPage;