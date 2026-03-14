import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { fetchJson } from '@/api/client'
import { toArray } from '@/utils/data'
import { fileToBase64 } from '@/utils/file'
import { Card, Btn, Input, Select, Modal, SectionHeader, Badge, Empty, Spinner } from '@/components/ui'

function StudentsPage() {
    const { classeId } = useParams()
    const navigate     = useNavigate()
    const [students, setStudents] = useState([])
    const [classes, setClasses]   = useState([])
    const [classe, setClasse]     = useState(null)
    const [loading, setLoading]   = useState(false)
    const [showAdd, setShowAdd]   = useState(false)
    const [showEdit, setShowEdit] = useState(false)
    const [selected, setSelected] = useState(null)
    const [saving, setSaving]     = useState(false)
    const [form, setForm]         = useState({ nom: '', prenom: '', email: '', annee: '', niveau: '', filiere: '' })
    const [photoFile, setPhotoFile] = useState(null)

    useEffect(() => {
        fetchJson('/classes')
            .then(d => {
                const list = toArray(d, 'classes')
                setClasses(list)
                const found = list.find(c => c.classeId === classeId)
                if (found) setClasse(found)
            })
            .catch(() => {})
    }, [classeId])

    const load = useCallback(async () => {
        setLoading(true)
        try {
            const d = await fetchJson(`/students?classeId=${encodeURIComponent(classeId)}`)
            setStudents(toArray(d, 'students'))
        } catch (e) {
            toast.error('Impossible de charger les étudiants')
        } finally {
            setLoading(false)
        }
    }, [classeId])

    useEffect(() => { if (classeId) load() }, [classeId, load])

    const handleAdd = async (e) => {
        e.preventDefault()
        if (!photoFile) { toast.error('Veuillez sélectionner une photo'); return }
        setSaving(true)
        try {
            const photo  = await fileToBase64(photoFile)
            const format = (photoFile.name.split('.').pop() || 'jpg').toLowerCase()
            await fetchJson('/students', {
                method: 'POST',
                body: JSON.stringify({ nom: form.nom, prenom: form.prenom, email: form.email,
                    niveau: form.niveau, filiere: form.filiere, annee: form.annee, photo, format }),
            })
            toast.success('Étudiant ajouté avec succès')
            setShowAdd(false)
            setForm({ nom: '', prenom: '', email: '', annee: '', niveau: '', filiere: '' })
            setPhotoFile(null)
            await load()
        } catch (e) {
            toast.error(e.message)
        } finally {
            setSaving(false)
        }
    }

    const handleEdit = async (e) => {
        e.preventDefault()
        setSaving(true)
        try {
            await fetchJson('/students', {
                method: 'PUT',
                body: JSON.stringify({ studentId: selected.studentId, nom: form.nom, prenom: form.prenom,
                    email: form.email, annee: form.annee }),
            })
            toast.success('Étudiant modifié avec succès')
            setShowEdit(false)
            await load()
        } catch (e) {
            toast.error(e.message)
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async (s) => {
        if (!confirm(`Supprimer ${s.nom} ${s.prenom} ? Cette action supprime aussi son visage de Rekognition.`)) return
        try {
            await fetchJson(`/students?studentId=${s.studentId}`, { method: 'DELETE' })
            toast.success('Étudiant supprimé')
            await load()
        } catch (e) {
            toast.error(e.message)
        }
    }

    const openEdit = (s) => {
        setSelected(s)
        setForm({ nom: s.nom || '', prenom: s.prenom || '', email: s.email || '', annee: s.annee || '', niveau: s.niveau || '', filiere: s.filiere || '' })
        setShowEdit(true)
    }

    const onClasseChange = (e) => {
        const sel = classes.find(c => c.classeId === e.target.value)
        if (sel) setForm(p => ({ ...p, niveau: sel.niveau, filiere: sel.filiere }))
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Breadcrumb */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#64748B' }}>
                <span style={{ cursor: 'pointer', color: '#1F4E79' }} onClick={() => navigate('/classes')}>Classes</span>
                <span>›</span>
                <span style={{ fontWeight: 600, color: '#1A2B4A' }}>
                    {classe ? `${classe.niveau} — ${classe.filiere}` : classeId}
                </span>
            </div>

            <Card>
                <SectionHeader
                    title={`Étudiants (${students.length})`}
                    action={
                        <div style={{ display: 'flex', gap: 8 }}>
                            <Btn size="sm" variant="outline" onClick={load}>Actualiser</Btn>
                            <Btn size="sm" variant="success"
                                onClick={() => navigate(`/classes/${classeId}/attendance`)}>
                                Prendre présences
                            </Btn>
                            <Btn size="sm" onClick={() => {
                                setForm({ nom: '', prenom: '', email: '', annee: new Date().getFullYear() + '-' + (new Date().getFullYear()+1),
                                    niveau: classe?.niveau || '', filiere: classe?.filiere || '' })
                                setPhotoFile(null)
                                setShowAdd(true)
                            }}>
                                + Ajouter étudiant
                            </Btn>
                        </div>
                    }
                />

                {loading ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '20px 0', color: '#64748B' }}>
                        <Spinner /> Chargement des étudiants...
                    </div>
                ) : students.length === 0 ? (
                    <Empty message="Aucun étudiant dans cette classe." />
                ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                        <thead>
                            <tr style={{ background: '#F8FAFF', borderBottom: '1px solid #E2EAF4' }}>
                                {['Étudiant', 'Email', 'Année', 'ID', 'Actions'].map((h, i) => (
                                    <th key={i} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11,
                                        fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {students.map(s => (
                                <tr key={s.studentId} style={{ borderBottom: '1px solid #F1F5F9' }}
                                    onMouseEnter={e => e.currentTarget.style.background = '#F8FAFF'}
                                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                    <td style={{ padding: '10px 14px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                            <div style={{
                                                width: 32, height: 32, borderRadius: '50%',
                                                background: '#EEF4FF', color: '#1F4E79',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontSize: 12, fontWeight: 700, flexShrink: 0,
                                            }}>
                                                {(s.nom?.[0] || '?').toUpperCase()}
                                            </div>
                                            <div>
                                                <p style={{ margin: 0, fontWeight: 600, color: '#1A2B4A' }}>
                                                    {s.nom} {s.prenom}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ padding: '10px 14px', color: '#64748B' }}>{s.email || '—'}</td>
                                    <td style={{ padding: '10px 14px' }}>
                                        {s.annee ? <Badge color="blue">{s.annee}</Badge> : <span style={{ color: '#94A3B8' }}>—</span>}
                                    </td>
                                    <td style={{ padding: '10px 14px', color: '#94A3B8', fontSize: 11 }}>{s.studentId}</td>
                                    <td style={{ padding: '10px 14px' }}>
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            <Btn size="sm" variant="outline" onClick={() => openEdit(s)}>Modifier</Btn>
                                            <Btn size="sm" variant="danger" onClick={() => handleDelete(s)}>Supprimer</Btn>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Card>

            {/* Modal Ajout */}
            <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Ajouter un étudiant" width={520}>
                <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <Input label="Nom" value={form.nom} onChange={e => setForm(p => ({ ...p, nom: e.target.value }))}
                            placeholder="ex: FAYE" required />
                        <Input label="Prénom" value={form.prenom} onChange={e => setForm(p => ({ ...p, prenom: e.target.value }))}
                            placeholder="ex: Mariam" required />
                    </div>
                    <Input label="Email" type="email" value={form.email}
                        onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                        placeholder="ex: faye@esmt.sn" required />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <Input label="Année académique" value={form.annee}
                            onChange={e => setForm(p => ({ ...p, annee: e.target.value }))}
                            placeholder="ex: 2025-2026" required />
                        <Select label="Classe" onChange={onClasseChange} value={
                            classes.find(c => c.niveau === form.niveau && c.filiere === form.filiere)?.classeId || ''
                        } required>
                            <option value="" disabled>Choisir une classe</option>
                            {classes.map(c => (
                                <option key={c.classeId} value={c.classeId}>
                                    {c.niveau} — {c.filiere}
                                </option>
                            ))}
                        </Select>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <label style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>Photo du visage *</label>
                        <input type="file" accept="image/*"
                            onChange={e => setPhotoFile(e.target.files?.[0] || null)}
                            style={{ fontSize: 13, border: '1px solid #D1D5DB', borderRadius: 8, padding: '6px 10px' }}
                            required />
                        <p style={{ margin: 0, fontSize: 11, color: '#94A3B8' }}>
                            Photo claire du visage de l'étudiant (jpg, png)
                        </p>
                    </div>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
                        <Btn variant="outline" onClick={() => setShowAdd(false)}>Annuler</Btn>
                        <Btn type="submit" disabled={saving}>{saving ? 'Enregistrement...' : 'Ajouter l\'étudiant'}</Btn>
                    </div>
                </form>
            </Modal>

            {/* Modal Modification */}
            <Modal open={showEdit} onClose={() => setShowEdit(false)} title="Modifier l'étudiant">
                <form onSubmit={handleEdit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <Input label="Nom" value={form.nom} onChange={e => setForm(p => ({ ...p, nom: e.target.value }))} required />
                        <Input label="Prénom" value={form.prenom} onChange={e => setForm(p => ({ ...p, prenom: e.target.value }))} required />
                    </div>
                    <Input label="Email" type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
                    <Input label="Année académique" value={form.annee} onChange={e => setForm(p => ({ ...p, annee: e.target.value }))} />
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
                        <Btn variant="outline" onClick={() => setShowEdit(false)}>Annuler</Btn>
                        <Btn type="submit" disabled={saving}>{saving ? 'Modification...' : 'Enregistrer'}</Btn>
                    </div>
                </form>
            </Modal>
        </div>
    )
}

export default StudentsPage