export function useAccess() {
  const checked = useState('access-checked', () => false)
  const granted = useState('access-granted', () => false)
  const loading = useState('access-loading', () => false)
  const error = useState('access-error', () => '')

  function message(value: unknown) {
    const cause = value as {
      data?: { statusMessage?: string }
      statusMessage?: string
      message?: string
    }
    return cause?.data?.statusMessage || cause?.statusMessage ||
      cause?.message || '验证失败，请稍后再试'
  }

  async function checkAccess() {
    if (checked.value) return granted.value
    loading.value = true
    try {
      const result = await $fetch<{ granted: boolean }>('/api/access/status')
      granted.value = result.granted
    } catch {
      granted.value = false
    } finally {
      checked.value = true
      loading.value = false
    }
    return granted.value
  }

  async function redeem(code: string) {
    error.value = ''
    loading.value = true
    try {
      await $fetch('/api/access/redeem', {
        method: 'POST',
        body: { code }
      })
      granted.value = true
      checked.value = true
      return true
    } catch (cause) {
      error.value = message(cause)
      return false
    } finally {
      loading.value = false
    }
  }

  return { checked, granted, loading, error, checkAccess, redeem }
}
