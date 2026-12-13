// Small wrapper around $fetch for the SAKAY mock REST API (JSON Server).
// The base URL comes from runtimeConfig.public.apiBase in nuxt.config.ts.
export const useApi = () => {
  const base = useRuntimeConfig().public.apiBase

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
