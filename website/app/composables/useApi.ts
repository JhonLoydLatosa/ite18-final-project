// Small wrapper around $fetch for the SAKAY mock REST API (JSON Server).
// The base URL comes from runtimeConfig.public.apiBase in nuxt.config.ts.
export const useApi = () => {
  const configuredBase = useRuntimeConfig().public.apiBase
  let base = configuredBase

  // When the mobile UI is opened from another device, localhost means that
  // device. In local development, point it at the API on the UI host instead.
  if (import.meta.client && window.location.protocol === 'http:') {
    try {
      const apiUrl = new URL(configuredBase)
      const isLocalApi = ['localhost', '127.0.0.1'].includes(apiUrl.hostname)
      const isLocalPage = ['localhost', '127.0.0.1'].includes(window.location.hostname)
      if (isLocalApi && !isLocalPage) {
        base = `${window.location.protocol}//${window.location.hostname}:${apiUrl.port || '3001'}${apiUrl.pathname}`
      }
    } catch {
      // Keep the configured base URL if it cannot be parsed.
    }
  }

  return <T>(path: string, options: Record<string, any> = {}) =>
    $fetch<T>(`${base}${path}`, options)
}

// Turns a failed request into a message that can be shown to the user.
export function apiErrorMessage(error: any): string {
  const status = error?.statusCode ?? error?.status ?? error?.response?.status
  if (!status) {
    return 'Cannot reach the server. Please check that the API is running and try again.'
  }

  const message = error?.data?.message
  if (Array.isArray(message)) return message.join('. ')
  if (typeof message === 'string' && message) return message
  return 'Something went wrong. Please try again.'
}
