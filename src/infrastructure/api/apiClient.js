/**
 * Thin fetch wrapper. This is the only place in the app that builds API URLs
 * or handles HTTP status codes. Callers receive parsed JSON or an Error.
 */

export const createApiClient = (baseUrl) => {
  const request = async (path, { method = 'GET', body, errorMessage } = {}) => {
    const options =
      method === 'GET'
        ? undefined
        : {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }

    let response
    try {
      response = await fetch(`${baseUrl}${path}`, options)
    } catch (err) {
      throw new Error(errorMessage || err.message)
    }

    if (!response.ok) {
      throw new Error(errorMessage || `Request failed with status ${response.status}`)
    }

    return response.json()
  }

  return {
    get: (path, options) => request(path, options),
    post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
    patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  }
}
