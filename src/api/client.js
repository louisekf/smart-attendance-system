import { API_BASE_URL } from '@/api/config'

export async function fetchJson(path, options = {}) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        headers: {
            'Content-Type': 'application/json',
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