export function toArray(payload, fallbackKey) {
    if (Array.isArray(payload)) return payload
    if (Array.isArray(payload?.[fallbackKey])) return payload[fallbackKey]
    return []
}

export function formatClassLabel(classe) {
    const niveau  = classe?.niveau  || 'Niveau inconnu'
    const filiere = classe?.filiere || 'Filière inconnue'
    return `${niveau} — ${filiere}`
}

export function formatDate(dateStr) {
    if (!dateStr) return 'N/A'
    const d = new Date(dateStr)
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
}

export function formatTime(timeStr) {
    if (!timeStr) return ''
    return timeStr.slice(0, 5)
}