import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { fetchJson } from '@/api/client'
import { toArray } from '@/utils/data'
import { Card, Btn, Input, Modal, SectionHeader, Badge, Empty, Spinner } from '@/components/ui'

function ProfesseursPage() {
    const [professeurs, setProfesseurs] = useState([])
    const [loading, setLoading]         = useState(false)
    const [showAdd, setShowAdd]         = useState(false)
    const [showEdit, setShowEdit]       = useState(false)
    const [selected, setSelected]       = useState(null)
    const [saving, setSaving]           = useState(false)
    const [form, setForm]               = useState({ nom: '', prenom: '', email: '', matiere: '' })

    const load = async () => {
        setLoading(true)
        try {
            const d = await fetchJson('/professeurs')
            setProfesseurs(toArray(d, 'professeurs'))
        } catch (e) {
            toast.error('Impossible de charger les professeurs')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { load() }, [])

    const handleAdd = async (e) => {
        e.preventDefault()
        setSaving(true)
        try {
            await fetchJson('/professeurs', {
                method: 'POST',
                body: JSON.stringify(form),
            })
            toast.success('Professeur créé avec succès')
            setShowAdd(false)
            setForm({ nom: '', prenom: '', email: '', matiere: '' })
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
            await fetchJson('/professeurs', {
                method: 'PUT',
                body: JSON.stringify({ professeurId: selected.professeurId, ...form }),
            })
            toast.success('Professeur modifié avec succès')
            setShowEdit(false)
            await load()
        } catch (e) {
            toast.error(e.message)
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async (p) => {
        if (!confirm(`Supprimer ${p.prenom} ${p.nom} ?`)) return
        try {
            await fetchJson(`/professeurs?professeurId=${p.professeurId}`, { method: 'DELETE' })
            toast.success('Professeur supprimé')
            await load()
        } catch (e) {
            toast.error(e.message)
        }
    }

    const openEdit = (p) => {
        setSelected(p)
        setForm({ nom: p.nom, prenom: p.prenom, email: p.email, matiere: p.matiere })
        setShowEdit(true)
    }

    const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <Card>
                <SectionHeader
                    title={`Professeurs (${professeurs.length})`}
                    action={
                        <div style={{ display: 'flex', gap: 8 }}>
                            <Btn size="sm" variant="outline" onClick={load}>Actualiser</Btn>
                            <Btn size="sm" onClick={() => { setForm({ nom: '', prenom: '', email: '', matiere: '' }); setShowAdd(true) }}>
                                + Nouveau professeur
                            </Btn>
                        </div>
                    }
                />

                {loading ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '20px 0', color: '#64748B' }}>
                        <Spinner /> Chargement...
                    </div>
                ) : professeurs.length === 0 ? (
                    <Empty message="Aucun professeur enregistré." />
                ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                        <thead>
                            <tr style={{ background: '#F8FAFF', borderBottom: '1px solid #E2EAF4' }}>
                                {['Professeur', 'Email', 'Matière principale', 'ID', 'Actions'].map((h, i) => (
                                    <th key={i} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11,
                                        fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {professeurs.map(p => (
                                <tr key={p.professeurId} style={{ borderBottom: '1px solid #F1F5F9' }}
                                    onMouseEnter={e => e.currentTarget.style.background = '#F8FAFF'}
                                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                    <td style={{ padding: '10px 14px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                            <div style={{
                                                width: 34, height: 34, borderRadius: '50%',
                                                background: '#F3E8FF', color: '#7C3AED',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontSize: 12, fontWeight: 700, flexShrink: 0,
                                            }}>
                                                {(p.prenom?.[0] || '?').toUpperCase()}
                                            </div>
                                            <div>
                                                <p style={{ margin: 0, fontWeight: 600, color: '#1A2B4A' }}>
                                                    {p.prenom} {p.nom}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ padding: '10px 14px', color: '#64748B' }}>{p.email}</td>
                                    <td style={{ padding: '10px 14px' }}>
                                        <Badge color="orange">{p.matiere}</Badge>
                                    </td>
                                    <td style={{ padding: '10px 14px', color: '#94A3B8', fontSize: 11 }}>{p.professeurId}</td>
                                    <td style={{ padding: '10px 14px' }}>
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            <Btn size="sm" variant="outline" onClick={() => openEdit(p)}>Modifier</Btn>
                                            <Btn size="sm" variant="danger" onClick={() => handleDelete(p)}>Supprimer</Btn>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Card>

            {/* Modal Ajout */}
            <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Nouveau professeur">
                <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <Input label="Nom" value={form.nom} onChange={f('nom')} placeholder="ex: DIOP" required />
                        <Input label="Prénom" value={form.prenom} onChange={f('prenom')} placeholder="ex: Mamadou" required />
                    </div>
                    <Input label="Email" type="email" value={form.email} onChange={f('email')} placeholder="ex: mdiop@esmt.sn" required />
                    <Input label="Matière principale" value={form.matiere} onChange={f('matiere')} placeholder="ex: Base de Données" required />
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
                        <Btn variant="outline" onClick={() => setShowAdd(false)}>Annuler</Btn>
                        <Btn type="submit" disabled={saving}>{saving ? 'Création...' : 'Créer le professeur'}</Btn>
                    </div>
                </form>
            </Modal>

            {/* Modal Modification */}
            <Modal open={showEdit} onClose={() => setShowEdit(false)} title="Modifier le professeur">
                <form onSubmit={handleEdit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <Input label="Nom" value={form.nom} onChange={f('nom')} required />
                        <Input label="Prénom" value={form.prenom} onChange={f('prenom')} required />
                    </div>
                    <Input label="Email" type="email" value={form.email} onChange={f('email')} required />
                    <Input label="Matière principale" value={form.matiere} onChange={f('matiere')} required />
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
                        <Btn variant="outline" onClick={() => setShowEdit(false)}>Annuler</Btn>
                        <Btn type="submit" disabled={saving}>{saving ? 'Modification...' : 'Enregistrer'}</Btn>
                    </div>
                </form>
            </Modal>
        </div>
    )
}

export default ProfesseursPage