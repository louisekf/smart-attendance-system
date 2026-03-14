import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { fetchJson } from '@/api/client'
import { toArray, formatDate } from '@/utils/data'
import { fileToBase64 } from '@/utils/file'
import { Card, Btn, Select, Badge, Spinner, StatCard } from '@/components/ui'

function AttendancePage() {
    const { classeId, coursId: coursIdParam } = useParams()
    const navigate = useNavigate()

    const [cours, setCours]           = useState([])
    const [selectedCoursId, setSelectedCoursId] = useState(coursIdParam || '')
    const [selectedCours, setSelectedCours]     = useState(null)
    const [uploadFile, setUploadFile] = useState(null)
    const [processing, setProcessing] = useState(false)
    const [step, setStep]             = useState('')
    const [error, setError]           = useState('')
    const [presences, setPresences]   = useState([])
    const [csvUrl, setCsvUrl]         = useState(null)
    const [date, setDate]             = useState(new Date().toISOString().slice(0, 10))
    const [classe, setClasse]         = useState(null)

    const presentRows = useMemo(() => presences.filter(r => r?.status?.toUpperCase() === 'PRESENT'), [presences])
    const absentRows  = useMemo(() => presences.filter(r => r?.status?.toUpperCase() === 'ABSENT'),  [presences])

    useEffect(() => {
        const loadData = async () => {
            try {
                const [coursData, classeData] = await Promise.all([
                    fetchJson(`/cours?classeId=${classeId}`),
                    fetchJson(`/classes?classeId=${classeId}`),
                ])
                const coursList = toArray(coursData, 'cours')
                setCours(coursList)
                if (classeData?.classe) setClasse(classeData.classe)

                if (coursIdParam) {
                    const found = coursList.find(c => c.coursId === coursIdParam)
                    if (found) setSelectedCours(found)
                }
            } catch (e) {
                console.error(e)
            }
        }
        loadData()
    }, [classeId, coursIdParam])

    const onCoursChange = (e) => {
        const id = e.target.value
        setSelectedCoursId(id)
        const found = cours.find(c => c.coursId === id)
        setSelectedCours(found || null)
        setPresences([])
        setCsvUrl(null)
    }

    const onStartAttendance = async (e) => {
        e.preventDefault()
        setError('')

        if (!uploadFile)      { toast.error('Sélectionnez une photo de classe'); return }
        if (!selectedCoursId) { toast.error('Sélectionnez un cours'); return }

        setProcessing(true)
        setPresences([])
        setCsvUrl(null)

        const toastId = toast.loading('Démarrage du workflow...')

        try {
            // Étape 1 — Upload photo
            setStep('📸 Upload de la photo en cours...')
            const photo    = await fileToBase64(uploadFile)
            const format   = (uploadFile.name.split('.').pop() || 'jpg').toLowerCase()
            const filename = `${Date.now()}-${uploadFile.name.replace(/\s+/g, '-')}`

            const uploadData = await fetchJson('/upload-classroom-photo', {
                method: 'POST',
                body: JSON.stringify({ filename, photo, format }),
            })

            const s3Key = uploadData?.s3Key
            if (!s3Key) throw new Error('Upload échoué : s3Key non retourné')

            // Étape 2 — Lancer Step Functions
            setStep('🔍 Analyse des visages en cours...')
            toast.loading('Analyse des visages...', { id: toastId })

            await fetchJson('/start-attendance', {
                method: 'POST',
                body: JSON.stringify({
                    classeId,
                    coursId: selectedCoursId,
                    bucket : 'projet-ml-faces-bucket',
                    s3Key,
                    date,
                }),
            })

            // Étape 3 — Attendre
            setStep('⏳ Traitement en cours (~10 secondes)...')
            toast.loading('Identification des étudiants...', { id: toastId })
            await new Promise(r => setTimeout(r, 12000))

            // Étape 4 — Récupérer résultats
            setStep('📊 Récupération des résultats...')
            const [attendanceData, reportData] = await Promise.all([
                fetchJson(`/attendance?classeId=${encodeURIComponent(classeId)}&date=${encodeURIComponent(date)}`),
                fetchJson(`/report?coursId=${encodeURIComponent(selectedCoursId)}`).catch(() => null),
            ])

            const rows = toArray(attendanceData, 'presences')
            const filteredRows = rows.filter(r => r.coursId === selectedCoursId)
            setPresences(filteredRows.length > 0 ? filteredRows : rows)

            if (reportData?.csvUrl) setCsvUrl(reportData.csvUrl)

            setStep('')
            toast.success(`Présences enregistrées : ${filteredRows.filter(r => r.status === 'PRESENT').length} présents`, { id: toastId })

        } catch (err) {
            setError(err.message)
            setStep('')
            toast.error(`Erreur : ${err.message}`, { id: toastId })
        } finally {
            setProcessing(false)
        }
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Breadcrumb */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#64748B' }}>
                <span style={{ cursor: 'pointer', color: '#1F4E79' }} onClick={() => navigate('/classes')}>Classes</span>
                <span>›</span>
                <span style={{ cursor: 'pointer', color: '#1F4E79' }}
                    onClick={() => navigate(`/classes/${classeId}/students`)}>
                    {classe ? `${classe.niveau} — ${classe.filiere}` : classeId}
                </span>
                <span>›</span>
                <span style={{ fontWeight: 600, color: '#1A2B4A' }}>Prise de présences</span>
            </div>

            {/* Formulaire */}
            <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E2EAF4', padding: '24px' }}>
                <h2 style={{ margin: '0 0 20px', fontSize: 16, fontWeight: 700, color: '#1A2B4A' }}>
                    Lancer la prise de présences
                </h2>

                <form onSubmit={onStartAttendance}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                        {/* Sélection cours */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <label style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>Cours *</label>
                            <select
                                value={selectedCoursId}
                                onChange={onCoursChange}
                                required
                                style={{ border: '1px solid #D1D5DB', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: '#1A2B4A', background: 'white', fontFamily: 'inherit' }}>
                                <option value="">Sélectionner un cours</option>
                                {cours.map(c => (
                                    <option key={c.coursId} value={c.coursId}>
                                        {c.matiere} — {formatDate(c.date)} {c.heure_debut}–{c.heure_fin}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Date */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <label style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>Date *</label>
                            <input type="date" value={date} onChange={e => setDate(e.target.value)}
                                style={{ border: '1px solid #D1D5DB', borderRadius: 8, padding: '8px 12px', fontSize: 13, fontFamily: 'inherit' }} />
                        </div>
                    </div>

                    {/* Infos cours sélectionné */}
                    {selectedCours && (
                        <div style={{ background: '#F0F4FF', borderRadius: 10, padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                            <InfoItem label="Matière"    value={selectedCours.matiere} />
                            <InfoItem label="Professeur" value={selectedCours.nomProfesseur} />
                            <InfoItem label="Horaire"    value={`${selectedCours.heure_debut} – ${selectedCours.heure_fin}`} />
                            <InfoItem label="Semestre"   value={selectedCours.semestre} />
                            <InfoItem label="Année"      value={selectedCours.annee} />
                        </div>
                    )}

                    {/* Upload photo */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
                        <label style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>Photo de la classe *</label>
                        <input type="file" accept="image/*"
                            onChange={e => setUploadFile(e.target.files?.[0] || null)}
                            style={{ border: '1px solid #D1D5DB', borderRadius: 8, padding: '8px 12px', fontSize: 13 }} />
                        <p style={{ margin: 0, fontSize: 11, color: '#94A3B8' }}>
                            Photo claire de toute la salle — les visages doivent être bien visibles
                        </p>
                    </div>

                    {/* Bouton + étape */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <Btn type="submit" size="lg" disabled={processing}>
                            {processing ? <><Spinner size={16} /> Workflow en cours...</> : '▶ Lancer la détection'}
                        </Btn>
                        {step && <p style={{ margin: 0, fontSize: 13, color: '#64748B' }}>{step}</p>}
                    </div>

                    {error && (
                        <div style={{ background: '#FEE2E2', color: '#991B1B', borderRadius: 8, padding: '10px 14px', marginTop: 12, fontSize: 13 }}>
                            {error}
                        </div>
                    )}
                </form>
            </div>

            {/* Résultats */}
            {presences.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* Stats */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                        <StatCard label="Total" value={presences.length} color="#1F4E79" />
                        <StatCard label="Présents" value={presentRows.length} color="#0F766E" />
                        <StatCard label="Absents"  value={absentRows.length}  color="#DC2626" />
                    </div>

                    {/* Taux + CSV */}
                    <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E2EAF4', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                        <div>
                            <p style={{ margin: 0, fontSize: 13, color: '#64748B' }}>Taux de présence</p>
                            <p style={{ margin: 0, fontSize: 28, fontWeight: 700, color: presentRows.length / presences.length >= 0.7 ? '#0F766E' : '#DC2626' }}>
                                {Math.round(presentRows.length / presences.length * 100)}%
                            </p>
                        </div>
                        {csvUrl && (
                            <a href={csvUrl} download target="_blank" rel="noopener noreferrer"
                                style={{ textDecoration: 'none' }}>
                                <Btn variant="secondary">
                                    <DownloadIcon /> Télécharger rapport CSV
                                </Btn>
                            </a>
                        )}
                    </div>

                    {/* Listes */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                        {/* Présents */}
                        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E2EAF4', padding: '20px' }}>
                            <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#0F766E', display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#0F766E', display: 'inline-block' }} />
                                Présents ({presentRows.length})
                            </h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                {presentRows.length === 0 ? (
                                    <p style={{ color: '#94A3B8', fontSize: 13 }}>Aucun présent</p>
                                ) : presentRows.map((r, i) => (
                                    <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                        background: '#F0FDF4', borderRadius: 8, padding: '8px 12px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#DCFCE7',
                                                color: '#166534', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontSize: 11, fontWeight: 700 }}>
                                                {(r.nom?.[0] || '?').toUpperCase()}
                                            </div>
                                            <span style={{ fontSize: 13, fontWeight: 500, color: '#1A2B4A' }}>
                                                {r.nom} {r.prenom}
                                            </span>
                                        </div>
                                        <Badge color="green">{r.similarity}%</Badge>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Absents */}
                        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E2EAF4', padding: '20px' }}>
                            <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#DC2626', display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#DC2626', display: 'inline-block' }} />
                                Absents ({absentRows.length})
                            </h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                {absentRows.length === 0 ? (
                                    <p style={{ color: '#94A3B8', fontSize: 13 }}>Aucun absent</p>
                                ) : absentRows.map((r, i) => (
                                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8,
                                        background: '#FFF5F5', borderRadius: 8, padding: '8px 12px' }}>
                                        <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#FEE2E2',
                                            color: '#991B1B', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            fontSize: 11, fontWeight: 700 }}>
                                            {(r.nom?.[0] || '?').toUpperCase()}
                                        </div>
                                        <span style={{ fontSize: 13, fontWeight: 500, color: '#1A2B4A' }}>
                                            {r.nom} {r.prenom}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

function InfoItem({ label, value }) {
    return (
        <div>
            <p style={{ margin: 0, fontSize: 10, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#1A2B4A' }}>{value || '—'}</p>
        </div>
    )
}

function DownloadIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 1v8M4 6l3 3 3-3M2 11h10" stroke="#1F4E79" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
    )
}

export default AttendancePage