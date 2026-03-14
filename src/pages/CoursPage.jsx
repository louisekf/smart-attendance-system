import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { fetchJson } from '@/api/client'
import { toArray, formatDate } from '@/utils/data'
import { Card, Btn, Input, Select, Modal, SectionHeader, Badge, Empty, Spinner } from '@/components/ui'

function CoursPage() {
    const navigate = useNavigate()
    const [cours, setCours]             = useState([])
    const [classes, setClasses]         = useState([])
    const [professeurs, setProfesseurs] = useState([])
    const [loading, setLoading]         = useState(false)
    const [showAdd, setShowAdd]         = useState(false)
    const [showEdit, setShowEdit]       = useState(false)
    const [selected, setSelected]       = useState(null)
    const [saving, setSaving]           = useState(false)
    const [filterClasse, setFilterClasse] = useState('')
    const [form, setForm] = useState({
        classeId: '', professeurId: '', matiere: '',
        semestre: '', date: '', heure_debut: '', heure_fin: '', annee: '',
    })

    const load = async () => {
        setLoading(true)
        try {
            const url = filterClasse ? `/cours?classeId=${filterClasse}` : '/cours'
            const [coursData, classesData, profsData] = await Promise.all([
                fetchJson(url),
                fetchJson('/classes'),
                fetchJson('/professeurs'),
            ])
            setCours(toArray(coursData, 'cours'))
            setClasses(toArray(classesData, 'classes'))
            setProfesseurs(toArray(profsData, 'professeurs'))
        } catch (e) {
            toast.error('Impossible de charger les cours')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { load() }, [filterClasse])

    const handleAdd = async (e) => {
        e.preventDefault()
        setSaving(true)
        try {
            await fetchJson('/cours', { method: 'POST', body: JSON.stringify(form) })
            toast.success('Cours créé avec succès')
            setShowAdd(false)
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
            await fetchJson('/cours', {
                method: 'PUT',
                body: JSON.stringify({ coursId: selected.coursId, ...form }),
            })
            toast.success('Cours modifié avec succès')
            setShowEdit(false)
            await load()
        } catch (e) {
            toast.error(e.message)
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async (c) => {
        if (!confirm(`Supprimer le cours ${c.matiere} du ${c.date} ?`)) return
        try {
            await fetchJson(`/cours?coursId=${c.coursId}`, { method: 'DELETE' })
            toast.success('Cours supprimé')
            await load()
        } catch (e) {
            toast.error(e.message)
        }
    }

    const openEdit = (c) => {
        setSelected(c)
        setForm({
            classeId: c.classeId, professeurId: c.professeurId, matiere: c.matiere,
            semestre: c.semestre, date: c.date, heure_debut: c.heure_debut, heure_fin: c.heure_fin, annee: c.annee,
        })
        setShowEdit(true)
    }

    const openAdd = () => {
        setForm({ classeId: '', professeurId: '', matiere: '',
            semestre: 'Semestre 1', date: new Date().toISOString().slice(0, 10),
            heure_debut: '08:00', heure_fin: '10:00',
            annee: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}` })
        setShowAdd(true)
    }

    const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))

    const semBadge = (s) => s === 'Semestre 1' ? 'blue' : 'orange'

    const CoursForm = ({ onSubmit, submitLabel }) => (
        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Select label="Classe" value={form.classeId} onChange={f('classeId')} required>
                    <option value="">Choisir une classe</option>
                    {classes.map(c => <option key={c.classeId} value={c.classeId}>{c.niveau} — {c.filiere}</option>)}
                </Select>
                <Select label="Professeur" value={form.professeurId} onChange={f('professeurId')} required>
                    <option value="">Choisir un professeur</option>
                    {professeurs.map(p => <option key={p.professeurId} value={p.professeurId}>{p.prenom} {p.nom}</option>)}
                </Select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Input label="Matière" value={form.matiere} onChange={f('matiere')} placeholder="ex: Base de Données" required />
                <Select label="Semestre" value={form.semestre} onChange={f('semestre')} required>
                    <option value="Semestre 1">Semestre 1</option>
                    <option value="Semestre 2">Semestre 2</option>
                </Select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <Input label="Date" type="date" value={form.date} onChange={f('date')} required />
                <Input label="Heure début" type="time" value={form.heure_debut} onChange={f('heure_debut')} required />
                <Input label="Heure fin" type="time" value={form.heure_fin} onChange={f('heure_fin')} required />
            </div>
            <Input label="Année académique" value={form.annee} onChange={f('annee')} placeholder="ex: 2025-2026" required />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
                <Btn variant="outline" onClick={() => { setShowAdd(false); setShowEdit(false) }}>Annuler</Btn>
                <Btn type="submit" disabled={saving}>{saving ? 'Enregistrement...' : submitLabel}</Btn>
            </div>
        </form>
    )

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <Card>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                    <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1A2B4A' }}>
                        Cours ({cours.length})
                    </h2>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <select
                            value={filterClasse}
                            onChange={e => setFilterClasse(e.target.value)}
                            style={{ border: '1px solid #D1D5DB', borderRadius: 8, padding: '6px 10px', fontSize: 13, color: '#374151', background: 'white', fontFamily: 'inherit' }}>
                            <option value="">Toutes les classes</option>
                            {classes.map(c => <option key={c.classeId} value={c.classeId}>{c.niveau} — {c.filiere}</option>)}
                        </select>
                        <Btn size="sm" variant="outline" onClick={load}>Actualiser</Btn>
                        <Btn size="sm" onClick={openAdd}>+ Nouveau cours</Btn>
                    </div>
                </div>

                {loading ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '20px 0', color: '#64748B' }}>
                        <Spinner /> Chargement des cours...
                    </div>
                ) : cours.length === 0 ? (
                    <Empty message="Aucun cours trouvé." />
                ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                        <thead>
                            <tr style={{ background: '#F8FAFF', borderBottom: '1px solid #E2EAF4' }}>
                                {['Matière', 'Classe', 'Professeur', 'Date', 'Horaire', 'Semestre', 'Actions'].map((h, i) => (
                                    <th key={i} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11,
                                        fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {cours.map(c => (
                                <tr key={c.coursId} style={{ borderBottom: '1px solid #F1F5F9' }}
                                    onMouseEnter={e => e.currentTarget.style.background = '#F8FAFF'}
                                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#1A2B4A' }}>{c.matiere}</td>
                                    <td style={{ padding: '10px 14px', color: '#64748B' }}>{c.classeId}</td>
                                    <td style={{ padding: '10px 14px', color: '#64748B' }}>{c.nomProfesseur || '—'}</td>
                                    <td style={{ padding: '10px 14px', color: '#64748B' }}>{formatDate(c.date)}</td>
                                    <td style={{ padding: '10px 14px', color: '#64748B' }}>{c.heure_debut}–{c.heure_fin}</td>
                                    <td style={{ padding: '10px 14px' }}>
                                        <Badge color={semBadge(c.semestre)}>{c.semestre}</Badge>
                                    </td>
                                    <td style={{ padding: '10px 14px' }}>
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            <Btn size="sm" variant="success"
                                                onClick={() => navigate(`/classes/${c.classeId}/attendance/${c.coursId}`)}>
                                                Présences
                                            </Btn>
                                            <Btn size="sm" variant="outline" onClick={() => openEdit(c)}>Modifier</Btn>
                                            <Btn size="sm" variant="danger" onClick={() => handleDelete(c)}>Supprimer</Btn>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Card>

            <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Nouveau cours" width={560}>
                <CoursForm onSubmit={handleAdd} submitLabel="Créer le cours" />
            </Modal>

            <Modal open={showEdit} onClose={() => setShowEdit(false)} title="Modifier le cours" width={560}>
                <CoursForm onSubmit={handleEdit} submitLabel="Enregistrer" />
            </Modal>
        </div>
    )
}

export default CoursPage