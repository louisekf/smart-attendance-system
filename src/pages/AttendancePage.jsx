import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from 'react-oidc-context'
import { toast } from 'sonner'
import { fetchJson } from '@/api/client'
import { toArray, formatDate } from '@/utils/data'
import { fileToBase64 } from '@/utils/file'
import { Spinner, StatCard, Badge } from '@/components/ui'

function AttendancePage() {
    const { classeId, coursId: coursIdParam } = useParams()
    const navigate = useNavigate()
    const auth     = useAuth()
    const groups   = auth.user?.profile?.['cognito:groups'] || []
    const isAdmin  = groups.includes('Admins')

    const [cours, setCours]                     = useState([])
    const [selectedCoursId, setSelectedCoursId] = useState(coursIdParam || '')
    const [selectedCours, setSelectedCours]     = useState(null)
    const [uploadFile, setUploadFile]           = useState(null)
    const [processing, setProcessing]           = useState(false)
    const [step, setStep]                       = useState('')
    const [error, setError]                     = useState('')
    const [presences, setPresences]             = useState([])
    const [csvUrl, setCsvUrl]                   = useState(null)
    const [date, setDate]                       = useState(new Date().toISOString().slice(0, 10))
    const [classe, setClasse]                   = useState(null)
    const [alreadyDone, setAlreadyDone]         = useState(false)
    const [showRelanceForm, setShowRelanceForm] = useState(false) // ✅ nouveau

    const presentRows = useMemo(() => presences.filter(r => r?.status?.toUpperCase() === 'PRESENT'), [presences])
    const absentRows  = useMemo(() => presences.filter(r => r?.status?.toUpperCase() === 'ABSENT'),  [presences])

    // ── Charger les cours ──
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
            } catch (e) { console.error(e) }
        }
        loadData()
    }, [classeId, coursIdParam])

    // ── Vérifier si liste existe déjà ──
    useEffect(() => {
        const checkExisting = async () => {
            if (!selectedCoursId) return
            setPresences([])
            setCsvUrl(null)
            setAlreadyDone(false)
            setShowRelanceForm(false)
            try {
                const data = await fetchJson(`/report?coursId=${selectedCoursId}`)
                if ((data?.total || 0) > 0) {
                    setAlreadyDone(true)
                    const attData = await fetchJson(`/attendance?classeId=${encodeURIComponent(classeId)}`)
                    const rows = toArray(attData, 'presences').filter(r => r.coursId === selectedCoursId)
                    if (rows.length > 0) {
                        setPresences(rows)
                        if (data?.csvUrl) setCsvUrl(data.csvUrl)
                    }
                }
            } catch (e) { console.log('Pas de liste existante') }
        }
        checkExisting()
    }, [selectedCoursId])

    const onCoursChange = (e) => {
        const id = e.target.value
        setSelectedCoursId(id)
        const found = cours.find(c => c.coursId === id)
        setSelectedCours(found || null)
    }

    // ── Lancer la détection ──
    const onStartAttendance = async (e) => {
        if (e) e.preventDefault()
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

            // Étape 2 — Lancer Step Functions (force=true car on relance)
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
                    force  : true, // ✅ toujours true ici car on a déjà confirmé
                }),
            })

            // Étape 3 — Polling
            toast.loading('Identification des étudiants...', { id: toastId })
            let attempts = 0
            let rows = []

            while (attempts < 10) {
                await new Promise(r => setTimeout(r, 3000))
                attempts++
                setStep(`⏳ Vérification des résultats... (${attempts * 3}s)`)
                try {
                    const data = await fetchJson(`/attendance?classeId=${encodeURIComponent(classeId)}`)
                    rows = toArray(data, 'presences').filter(r => r.coursId === selectedCoursId)
                    if (rows.length > 0) break
                } catch (e) { console.log('Pas encore prêt...') }
            }

            if (rows.length === 0) throw new Error('Aucun résultat après 30 secondes.')

            setPresences(rows)
            setAlreadyDone(true)
            setShowRelanceForm(false)

            try {
                const reportData = await fetchJson(`/report?coursId=${encodeURIComponent(selectedCoursId)}`)
                if (reportData?.csvUrl) setCsvUrl(reportData.csvUrl)
            } catch (e) {}

            setStep('')
            toast.success(
                `✅ ${rows.filter(r => r.status === 'PRESENT').length} présents sur ${rows.length}`,
                { id: toastId }
            )

        } catch (err) {
            setError(err.message)
            setStep('')
            toast.error(`Erreur : ${err.message}`, { id: toastId })
        } finally {
            setProcessing(false)
        }
    }

    // ── Demander confirmation relance ──
    const handleRelance = () => {
        if (confirm('⚠️ Relancer la détection ?\n\nLes anciennes présences seront supprimées et remplacées par les nouvelles.')) {
            setShowRelanceForm(true)
            setUploadFile(null)
        }
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Breadcrumb */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#64748B' }}>
                <span style={{ cursor: 'pointer', color: '#1F4E79' }}
                    onClick={() => navigate(isAdmin ? '/classes' : '/presences')}>
                    {isAdmin ? 'Classes' : 'Présences'}
                </span>
                <span>›</span>
                {isAdmin && (
                    <>
                        <span style={{ cursor: 'pointer', color: '#1F4E79' }}
                            onClick={() => navigate(`/classes/${classeId}/students`)}>
                            {classe ? `${classe.niveau} — ${classe.filiere}` : classeId}
                        </span>
                        <span>›</span>
                    </>
                )}
                <span style={{ fontWeight: 600, color: '#1A2B4A' }}>
                    {alreadyDone ? 'Résultats de présences' : 'Prise de présences'}
                </span>
            </div>

            {/* ── CAS 1 : Liste déjà générée — afficher résultats ── */}
            {alreadyDone && presences.length > 0 && !showRelanceForm && (
                <>
                    {/* Bandeau résultats */}
                    <div style={{
                        background: '#F0FDF4', border: '1px solid #86EFAC',
                        borderRadius: 12, padding: '16px 20px',
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        flexWrap: 'wrap', gap: 12,
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <span style={{ fontSize: 24 }}>✅</span>
                            <div>
                                <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#166534' }}>
                                    Liste de présences générée
                                </p>
                                {selectedCours && (
                                    <p style={{ margin: '2px 0 0', fontSize: 12, color: '#16A34A' }}>
                                        {selectedCours.matiere} — {formatDate(selectedCours.date)} {selectedCours.heure_debut}–{selectedCours.heure_fin}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            {csvUrl && (
                                <a href={csvUrl} download target="_blank" rel="noopener noreferrer"
                                    style={{ textDecoration: 'none' }}>
                                    <button style={{
                                        padding: '7px 14px', borderRadius: 8, border: 'none',
                                        background: '#DCFCE7', color: '#166534',
                                        cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'inherit',
                                    }}>⬇ Télécharger CSV</button>
                                </a>
                            )}
                            {/* Bouton relancer seulement pour le surveillant */}
                            {!isAdmin && (
                                <button onClick={handleRelance} style={{
                                    padding: '7px 14px', borderRadius: 8,
                                    border: '1px solid #FCD34D', background: 'white',
                                    color: '#92400E', cursor: 'pointer',
                                    fontSize: 12, fontWeight: 600, fontFamily: 'inherit',
                                }}>
                                    🔄 Relancer la détection
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Résultats */}
                    <ResultSection
                        presences={presences}
                        presentRows={presentRows}
                        absentRows={absentRows}
                        csvUrl={csvUrl}
                    />
                </>
            )}

            {/* ── CAS 2 : Pas de liste OU relance demandée ── */}
            {(!alreadyDone || showRelanceForm) && !isAdmin && (
                <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E2EAF4', padding: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1A2B4A' }}>
                            {showRelanceForm ? '🔄 Relancer la détection' : '▶ Lancer la prise de présences'}
                        </h2>
                        {showRelanceForm && (
                            <button onClick={() => setShowRelanceForm(false)} style={{
                                padding: '5px 12px', borderRadius: 6, border: '1px solid #D1D5DB',
                                background: 'white', color: '#64748B', cursor: 'pointer',
                                fontSize: 12, fontFamily: 'inherit',
                            }}>Annuler</button>
                        )}
                    </div>

                    {/* Avertissement relance */}
                    {showRelanceForm && (
                        <div style={{
                            background: '#FEF3C7', border: '1px solid #FCD34D',
                            borderRadius: 8, padding: '10px 14px', marginBottom: 16,
                            fontSize: 13, color: '#92400E',
                        }}>
                            ⚠️ Les anciennes présences seront supprimées et remplacées par les nouvelles.
                        </div>
                    )}

                    <form onSubmit={onStartAttendance}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <label style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>Cours *</label>
                                <select value={selectedCoursId} onChange={onCoursChange} required
                                    style={{ border: '1px solid #D1D5DB', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: '#1A2B4A', background: 'white', fontFamily: 'inherit' }}>
                                    <option value="">Sélectionner un cours</option>
                                    {cours.map(c => (
                                        <option key={c.coursId} value={c.coursId}>
                                            {c.matiere} — {formatDate(c.date)} {c.heure_debut}–{c.heure_fin}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <label style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>Date *</label>
                                <input type="date" value={date} onChange={e => setDate(e.target.value)}
                                    style={{ border: '1px solid #D1D5DB', borderRadius: 8, padding: '8px 12px', fontSize: 13, fontFamily: 'inherit' }} />
                            </div>
                        </div>

                        {selectedCours && (
                            <div style={{ background: '#F0F4FF', borderRadius: 10, padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                                <InfoItem label="Matière"    value={selectedCours.matiere} />
                                <InfoItem label="Professeur" value={selectedCours.nomProfesseur} />
                                <InfoItem label="Horaire"    value={`${selectedCours.heure_debut} – ${selectedCours.heure_fin}`} />
                                <InfoItem label="Semestre"   value={selectedCours.semestre} />
                                <InfoItem label="Année"      value={selectedCours.annee} />
                            </div>
                        )}

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
                            <label style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>Photo de la classe *</label>
                            <input type="file" accept="image/*"
                                onChange={e => setUploadFile(e.target.files?.[0] || null)}
                                style={{ border: '1px solid #D1D5DB', borderRadius: 8, padding: '8px 12px', fontSize: 13 }} />
                            <p style={{ margin: 0, fontSize: 11, color: '#94A3B8' }}>
                                Photo claire de toute la salle — les visages doivent être bien visibles
                            </p>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                            <button type="submit" disabled={processing} style={{
                                display: 'inline-flex', alignItems: 'center', gap: 8,
                                padding: '10px 20px', borderRadius: 8, border: 'none',
                                background: processing ? '#94A3B8' : (showRelanceForm ? '#D97706' : '#1F4E79'),
                                color: 'white', fontSize: 14, fontWeight: 600,
                                cursor: processing ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                            }}>
                                {processing
                                    ? <><Spinner size={16} /> Workflow en cours...</>
                                    : showRelanceForm ? '🔄 Relancer la détection' : '▶ Lancer la détection'}
                            </button>
                            {step && <p style={{ margin: 0, fontSize: 13, color: '#64748B' }}>{step}</p>}
                        </div>

                        {error && (
                            <div style={{ background: '#FEE2E2', color: '#991B1B', borderRadius: 8, padding: '10px 14px', marginTop: 12, fontSize: 13 }}>
                                {error}
                            </div>
                        )}
                    </form>
                </div>
            )}

            {/* ── Message pour Admin si pas de liste ── */}
            {isAdmin && !alreadyDone && (
                <div style={{
                    background: 'white', borderRadius: 12, border: '1px solid #E2EAF4',
                    padding: '40px', textAlign: 'center',
                }}>
                    <p style={{ fontSize: 32, margin: '0 0 12px' }}>⏳</p>
                    <p style={{ fontSize: 14, fontWeight: 600, color: '#1A2B4A', margin: '0 0 6px' }}>
                        Aucune liste de présences pour ce cours
                    </p>
                    <p style={{ fontSize: 13, color: '#94A3B8', margin: 0 }}>
                        Le surveillant n'a pas encore généré la liste de présences pour ce cours.
                    </p>
                </div>
            )}
        </div>
    )
}

// ── Section résultats ──
function ResultSection({ presences, presentRows, absentRows, csvUrl }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                <StatCard label="Total"    value={presences.length}   color="#1F4E79" />
                <StatCard label="Présents" value={presentRows.length} color="#0F766E" />
                <StatCard label="Absents"  value={absentRows.length}  color="#DC2626" />
            </div>

            <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E2EAF4', padding: '16px 20px' }}>
                <p style={{ margin: 0, fontSize: 13, color: '#64748B' }}>Taux de présence</p>
                <p style={{ margin: 0, fontSize: 28, fontWeight: 700,
                    color: presentRows.length / presences.length >= 0.7 ? '#0F766E' : '#DC2626' }}>
                    {Math.round(presentRows.length / presences.length * 100)}%
                </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E2EAF4', padding: '20px' }}>
                    <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#0F766E',
                        display: 'flex', alignItems: 'center', gap: 8 }}>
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

                <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E2EAF4', padding: '20px' }}>
                    <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#DC2626',
                        display: 'flex', alignItems: 'center', gap: 8 }}>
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

export default AttendancePage