import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { fetchJson } from '@/api/client'
import { toArray, formatDate } from '@/utils/data'
import { useAuth } from 'react-oidc-context'

const inputStyle = {
    border: '1px solid #D1D5DB', borderRadius: 8,
    padding: '8px 12px', fontSize: 13, color: '#1A2B4A',
    background: 'white', outline: 'none', fontFamily: 'inherit',
    width: '100%', boxSizing: 'border-box',
}
const labelStyle = { fontSize: 12, fontWeight: 500, color: '#374151', display: 'block', marginBottom: 4 }
const fieldStyle = { display: 'flex', flexDirection: 'column' }

function CoursForm({ form, onChange, classes, professeurs, onSubmit, onCancel, saving, submitLabel }) {
    return (
        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={fieldStyle}>
                    <label style={labelStyle}>Classe *</label>
                    <select name="classeId" value={form.classeId} onChange={onChange} required style={inputStyle}>
                        <option value="">Choisir une classe</option>
                        {classes.map(c => <option key={c.classeId} value={c.classeId}>{c.niveau} — {c.filiere}</option>)}
                    </select>
                </div>
                <div style={fieldStyle}>
                    <label style={labelStyle}>Professeur *</label>
                    <select name="professeurId" value={form.professeurId} onChange={onChange} required style={inputStyle}>
                        <option value="">Choisir un professeur</option>
                        {professeurs.map(p => <option key={p.professeurId} value={p.professeurId}>{p.prenom} {p.nom}</option>)}
                    </select>
                </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={fieldStyle}>
                    <label style={labelStyle}>Matière *</label>
                    <input type="text" name="matiere" value={form.matiere} onChange={onChange}
                        placeholder="ex: Base de Données" required style={inputStyle} />
                </div>
                <div style={fieldStyle}>
                    <label style={labelStyle}>Semestre *</label>
                    <select name="semestre" value={form.semestre} onChange={onChange} required style={inputStyle}>
                        <option value="Semestre 1">Semestre 1</option>
                        <option value="Semestre 2">Semestre 2</option>
                    </select>
                </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div style={fieldStyle}>
                    <label style={labelStyle}>Date *</label>
                    <input type="date" name="date" value={form.date} onChange={onChange} required style={inputStyle} />
                </div>
                <div style={fieldStyle}>
                    <label style={labelStyle}>Heure début *</label>
                    <input type="time" name="heure_debut" value={form.heure_debut} onChange={onChange} required style={inputStyle} />
                </div>
                <div style={fieldStyle}>
                    <label style={labelStyle}>Heure fin *</label>
                    <input type="time" name="heure_fin" value={form.heure_fin} onChange={onChange} required style={inputStyle} />
                </div>
            </div>
            <div style={fieldStyle}>
                <label style={labelStyle}>Année académique *</label>
                <input type="text" name="annee" value={form.annee} onChange={onChange}
                    placeholder="ex: 2025-2026" required style={inputStyle} />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
                <button type="button" onClick={onCancel} style={{
                    padding: '8px 16px', borderRadius: 8, border: '1px solid #D1D5DB',
                    background: 'white', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit',
                }}>Annuler</button>
                <button type="submit" disabled={saving} style={{
                    padding: '8px 16px', borderRadius: 8, border: 'none',
                    background: saving ? '#94A3B8' : '#1F4E79', color: 'white',
                    cursor: saving ? 'not-allowed' : 'pointer', fontSize: 13, fontFamily: 'inherit',
                }}>{saving ? 'Enregistrement...' : submitLabel}</button>
            </div>
        </form>
    )
}

function CoursPage() {
    const navigate = useNavigate()
    const [cours, setCours]               = useState([])
    const [classes, setClasses]           = useState([])
    const [professeurs, setProfesseurs]   = useState([])
    const [loading, setLoading]           = useState(false)
    const [showAdd, setShowAdd]           = useState(false)
    const [showEdit, setShowEdit]         = useState(false)
    const [selected, setSelected]         = useState(null)
    const [saving, setSaving]             = useState(false)
    const [filterClasse, setFilterClasse] = useState('')
    const [coursAvecListe, setCoursAvecListe] = useState({})  // ✅ nouveau
    const auth    = useAuth()
    const groups  = auth.user?.profile?.['cognito:groups'] || []
    const isAdmin = groups.includes('Admins')
    const [form, setForm] = useState({
        classeId: '', professeurId: '', matiere: '',
        semestre: 'Semestre 1', date: '', heure_debut: '', heure_fin: '', annee: '',
    })

    const handleChange = (e) => {
        const { name, value } = e.target
        setForm(prev => ({ ...prev, [name]: value }))
    }

    // ✅ Vérifier quels cours ont déjà une liste de présences
    const checkListesExistantes = async (coursList) => {
        const result = {}
        await Promise.all(
            coursList.map(async (c) => {
                try {
                    const data = await fetchJson(`/report?coursId=${c.coursId}`)
                    result[c.coursId] = (data?.total || 0) > 0
                } catch {
                    result[c.coursId] = false
                }
            })
        )
        setCoursAvecListe(result)
    }

    const load = async () => {
        setLoading(true)
        try {
            const url = filterClasse ? `/cours?classeId=${filterClasse}` : '/cours'
            const [coursData, classesData, profsData] = await Promise.all([
                fetchJson(url),
                fetchJson('/classes'),
                fetchJson('/professeurs'),
            ])
            const coursList = toArray(coursData, 'cours')
            setCours(coursList)
            setClasses(toArray(classesData, 'classes'))
            setProfesseurs(toArray(profsData, 'professeurs'))
            // ✅ Vérifier les listes existantes
            await checkListesExistantes(coursList)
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

    const openAdd = () => {
        setForm({
            classeId: '', professeurId: '', matiere: '',
            semestre: 'Semestre 1',
            date: new Date().toISOString().slice(0, 10),
            heure_debut: '08:00', heure_fin: '10:00',
            annee: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
        })
        setShowAdd(true)
    }

    const openEdit = (c) => {
        setSelected(c)
        setForm({
            classeId: c.classeId, professeurId: c.professeurId, matiere: c.matiere,
            semestre: c.semestre || 'Semestre 1', date: c.date,
            heure_debut: c.heure_debut, heure_fin: c.heure_fin, annee: c.annee,
        })
        setShowEdit(true)
    }

    const modalStyle = {
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 1000, padding: 20,
    }
    const modalBoxStyle = {
        background: 'white', borderRadius: 16, padding: 28,
        width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto',
    }
    const closeBtnStyle = {
        background: '#F1F5F9', border: 'none', borderRadius: 8,
        width: 30, height: 30, cursor: 'pointer', fontSize: 16, color: '#64748B',
    }
    const getClasseLabel = (classeId) => {
        const cl = classes.find(c => c.classeId === classeId)
        return cl ? `${cl.niveau} — ${cl.filiere}` : classeId
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ background: 'white', borderRadius: 12, border: '1px solid #E2EAF4', padding: '20px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                    <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1A2B4A' }}>Cours ({cours.length})</h2>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <select value={filterClasse} onChange={e => setFilterClasse(e.target.value)}
                            style={{ ...inputStyle, width: 'auto' }}>
                            <option value="">Toutes les classes</option>
                            {classes.map(c => <option key={c.classeId} value={c.classeId}>{c.niveau} — {c.filiere}</option>)}
                        </select>
                        <button onClick={load} style={{
                            padding: '7px 14px', borderRadius: 8, border: '1px solid #D1D5DB',
                            background: 'white', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit',
                        }}>Actualiser</button>
                        <button onClick={openAdd} style={{
                            padding: '7px 14px', borderRadius: 8, border: 'none',
                            background: '#1F4E79', color: 'white', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit',
                        }}>+ Nouveau cours</button>
                    </div>
                </div>

                {loading ? (
                    <p style={{ color: '#64748B', fontSize: 13 }}>Chargement des cours...</p>
                ) : cours.length === 0 ? (
                    <p style={{ color: '#94A3B8', fontSize: 13, textAlign: 'center', padding: '32px 0' }}>Aucun cours trouvé.</p>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                            <thead>
                                <tr style={{ background: '#F8FAFF', borderBottom: '1px solid #E2EAF4' }}>
                                    {['Matière', 'Classe', 'Professeur', 'Date', 'Horaire', 'Semestre', 'Statut', 'Actions'].map((h, i) => (
                                        <th key={i} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11,
                                            fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {cours.map(c => (
                                    <tr key={c.coursId} style={{ borderBottom: '1px solid #F1F5F9' }}>
                                        <td style={{ padding: '10px 14px', fontWeight: 600, color: '#1A2B4A' }}>{c.matiere}</td>
                                        <td style={{ padding: '10px 14px', color: '#64748B' }}>{getClasseLabel(c.classeId)}</td>
                                        <td style={{ padding: '10px 14px', color: '#64748B' }}>{c.nomProfesseur || '—'}</td>
                                        <td style={{ padding: '10px 14px', color: '#64748B' }}>{formatDate(c.date)}</td>
                                        <td style={{ padding: '10px 14px', color: '#64748B' }}>{c.heure_debut}–{c.heure_fin}</td>
                                        <td style={{ padding: '10px 14px' }}>
                                            <span style={{
                                                background: c.semestre === 'Semestre 1' ? '#EEF4FF' : '#FEF3C7',
                                                color: c.semestre === 'Semestre 1' ? '#1D4ED8' : '#92400E',
                                                fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
                                            }}>{c.semestre}</span>
                                        </td>
                                        {/* ✅ Colonne Statut liste */}
                                        <td style={{ padding: '10px 14px' }}>
                                            <span style={{
                                                fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 20,
                                                background: coursAvecListe[c.coursId] ? '#DCFCE7' : '#F1F5F9',
                                                color: coursAvecListe[c.coursId] ? '#166534' : '#64748B',
                                            }}>
                                                {coursAvecListe[c.coursId] ? '✅ Générée' : '⏳ En attente'}
                                            </span>
                                        </td>
                                        <td style={{ padding: '10px 14px' }}>
                                            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                                {isAdmin ? (
                                                    coursAvecListe[c.coursId] ? (
                                                        <button
                                                            onClick={() => navigate(`/classes/${c.classeId}/attendance/${c.coursId}`)}
                                                            style={{
                                                                padding: '5px 10px', borderRadius: 6, border: 'none',
                                                                background: '#EEF4FF', color: '#1D4ED8',
                                                                cursor: 'pointer', fontSize: 12, fontFamily: 'inherit', fontWeight: 600,
                                                            }}>
                                                            Voir résultats
                                                        </button>
                                                    ) : (
                                                        <span style={{ fontSize: 11, color: '#94A3B8', fontStyle: 'italic' }}>
                                                            En attente
                                                        </span>
                                                    )
                                                ) : (
                                                    <button
                                                        onClick={() => navigate(`/presences/${c.classeId}/${c.coursId}`)}
                                                        style={{
                                                            padding: '5px 10px', borderRadius: 6, border: 'none',
                                                            background: coursAvecListe[c.coursId] ? '#EEF4FF' : '#DCFCE7',
                                                            color: coursAvecListe[c.coursId] ? '#1D4ED8' : '#166534',
                                                            cursor: 'pointer', fontSize: 12, fontFamily: 'inherit', fontWeight: 600,
                                                        }}>
                                                        {coursAvecListe[c.coursId] ? 'Voir résultats' : 'Prendre présences'}
                                                    </button>
                                                )}
                                                {/* Modifier et Supprimer seulement pour l'admin */}
                                                {isAdmin && (
                                                    <>
                                                        <button onClick={() => openEdit(c)} style={{
                                                            padding: '5px 10px', borderRadius: 6, border: '1px solid #D1D5DB',
                                                            background: 'white', color: '#374151', cursor: 'pointer', fontSize: 12, fontFamily: 'inherit',
                                                        }}>Modifier</button>
                                                        <button onClick={() => handleDelete(c)} style={{
                                                            padding: '5px 10px', borderRadius: 6, border: 'none',
                                                            background: '#FEE2E2', color: '#991B1B', cursor: 'pointer', fontSize: 12, fontFamily: 'inherit',
                                                        }}>Supprimer</button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {showAdd && (
                <div style={modalStyle} onClick={() => setShowAdd(false)}>
                    <div style={modalBoxStyle} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1A2B4A' }}>Nouveau cours</h3>
                            <button onClick={() => setShowAdd(false)} style={closeBtnStyle}>✕</button>
                        </div>
                        <CoursForm form={form} onChange={handleChange} classes={classes} professeurs={professeurs}
                            onSubmit={handleAdd} onCancel={() => setShowAdd(false)} saving={saving} submitLabel="Créer le cours" />
                    </div>
                </div>
            )}

            {showEdit && (
                <div style={modalStyle} onClick={() => setShowEdit(false)}>
                    <div style={modalBoxStyle} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1A2B4A' }}>Modifier le cours</h3>
                            <button onClick={() => setShowEdit(false)} style={closeBtnStyle}>✕</button>
                        </div>
                        <CoursForm form={form} onChange={handleChange} classes={classes} professeurs={professeurs}
                            onSubmit={handleEdit} onCancel={() => setShowEdit(false)} saving={saving} submitLabel="Enregistrer" />
                    </div>
                </div>
            )}
        </div>
    )
}

export default CoursPage