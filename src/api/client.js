import { API_BASE_URL } from '@/api/config'

export async function fetchJson(path, options = {}) {
    const token = getToken()

    const response = await fetch(`${API_BASE_URL}${path}`, {
        headers: {
            'Content-Type' : 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            ...(options.headers || {}),
        },
        ...options,
    })

    if (!response.ok) {
        const text = await response.text()
        let message = text
        try {
            const json = JSON.parse(text)
            message = json.message || json.error || text
        } catch {}
        throw new Error(message || `Erreur API: ${response.status}`)
    }

    if (response.status === 204) return null
    return response.json()
}

function getToken() {
    try {
        const keys    = Object.keys(localStorage)
        const userKey = keys.find(k => k.startsWith('oidc.user:'))
        if (userKey) {
            const user = JSON.parse(localStorage.getItem(userKey))
            return user?.id_token || null
        }
    } catch (e) {
        return null
    }
    return null
}