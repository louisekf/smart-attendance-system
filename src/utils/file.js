export async function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
            const result = String(reader.result || '')
            const [, base64 = ''] = result.split(',')
            resolve(base64)
        }
        reader.onerror = reject
        reader.readAsDataURL(file)
    })
}