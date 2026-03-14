import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { fetchJson } from '@/api/client'
import { toArray } from '@/utils/data'
import { Card, Btn, Input, Modal, SectionHeader, Badge, Empty, Spinner } from '@/components/ui'

function ClassesPage() {
    const navigate = useNavigate()
    const [classes, setClasses]   = useState([])
    const [loading, setLoading]   = useState(false)
    const [showAdd, setShowAdd]   = useState(false)
    const [showEdit, setShowEdit] = useState(false)
    const [selected, setSelected] = useState(null)
    const [form, setForm]         = useState({ niveau: '', filiere: '' })
    const [saving, setSaving]     = useState(false)

    const load = async () => {
        setLoading(true)
        try {
            const data = await fetchJson('/classes')
            setClasses(toArray(data, 'classes'))
        } catch (e) {
            toast.error('Impossible de charger les classes')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { load() }, [])

    const handleAdd = async (e) => {
        e.preventDefault()
        setSaving(true)
        try {
            await fetchJson('/classes', {
                method: 'POST',
                body: JSON.stringify({ niveau: form.niveau, filiere: form.filiere }),
            })
            toast.success('Classe créée avec succès')
            setForm({ niveau: '', filiere: '' })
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
            await fetchJson('/classes', {
                method: 'PUT',
                body: JSON.stringify({ classeId: selected.classeId, niveau: form.niveau, filiere: form.filiere }),
            })
            toast.success('Classe modifiée avec succès')
            setShowEdit(false)
            await load()
        } catch (e) {
            toast.error(e.message)
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async (cl) => {
        if (!confirm(`Supprimer la classe ${cl.niveau} — ${cl.filiere} ?`)) return
        try {
            await fetchJson(`/classes?classeId=${cl.classeId}`, { method: 'DELETE' })
            toast.success('Classe supprimée')
            await load()
        } catch (e) {
            toast.error(e.message)
        }
    }

    const openEdit = (cl) => {
        setSelected(cl)
        setForm({ niveau: cl.niveau, filiere: cl.filiere })
        setShowEdit(true)
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <Card>
                <SectionHeader
                    title={`Classes (${classes.length})`}
                    action={
                        <div style={{ display: 'flex', gap: 8 }}>
                            <Btn size="sm" variant="outline" onClick={load}>Actualiser</Btn>
                            <Btn size="sm" onClick={() => { setForm({ niveau: '', filiere: '' }); setShowAdd(true) }}>
                                + Nouvelle classe
                            </Btn>
                        </div>
                    }
                />

                {loading ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '20px 0', color: '#64748B' }}>
                        <Spinner /> Chargement...
                    </div>
                ) : classes.length === 0 ? (
                    <Empty message="Aucune classe enregistrée. Créez votre première classe." />
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
                        {classes.map(cl => (
                            <div key={cl.classeId} style={{
                                border: '1px solid #E2EAF4',
                                borderRadius: 10,
                                padding: '14px 16px',
                                background: '#FAFCFF',
                            }}>
                                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                                    <div>
                                        <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#1A2B4A' }}>
                                            {cl.niveau}
                                        </p>
                                        <p style={{ margin: '2px 0 0', fontSize: 13, color: '#64748B' }}>{cl.filiere}</p>
                                        <p style={{ margin: '4px 0 0', fontSize: 11, color: '#94A3B8' }}>{cl.classeId}</p>
                                    </div>
                                    <Badge color="blue">Classe</Badge>
                                </div>
                                <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
                                    <Btn size="sm" variant="primary"
                                        onClick={() => navigate(`/classes/${cl.classeId}/students`)}>
                                        Étudiants
                                    </Btn>
                                    <Btn size="sm" variant="secondary"
                                        onClick={() => navigate('/cours')}>
                                        Cours
                                    </Btn>
                                    <Btn size="sm" variant="outline" onClick={() => openEdit(cl)}>
                                        Modifier
                                    </Btn>
                                    <Btn size="sm" variant="danger" onClick={() => handleDelete(cl)}>
                                        Supprimer
                                    </Btn>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Card>

            {/* Modal Ajout */}
            <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Nouvelle classe">
                <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <Input label="Niveau" value={form.niveau} onChange={e => setForm(p => ({ ...p, niveau: e.target.value }))}
                        placeholder="ex: Master 2" required />
                    <Input label="Filière" value={form.filiere} onChange={e => setForm(p => ({ ...p, filiere: e.target.value }))}
                        placeholder="ex: Master ISI" required />
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
                        <Btn variant="outline" onClick={() => setShowAdd(false)}>Annuler</Btn>
                        <Btn type="submit" disabled={saving}>{saving ? 'Création...' : 'Créer la classe'}</Btn>
                    </div>
                </form>
            </Modal>

            {/* Modal Modification */}
            <Modal open={showEdit} onClose={() => setShowEdit(false)} title="Modifier la classe">
                <form onSubmit={handleEdit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <Input label="Niveau" value={form.niveau} onChange={e => setForm(p => ({ ...p, niveau: e.target.value }))}
                        placeholder="ex: Master 2" required />
                    <Input label="Filière" value={form.filiere} onChange={e => setForm(p => ({ ...p, filiere: e.target.value }))}
                        placeholder="ex: Master ISI" required />
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
                        <Btn variant="outline" onClick={() => setShowEdit(false)}>Annuler</Btn>
                        <Btn type="submit" disabled={saving}>{saving ? 'Modification...' : 'Enregistrer'}</Btn>
                    </div>
                </form>
            </Modal>
        </div>
    )
}

export default ClassesPage