export async function api(method, id, body) {
  const res = await fetch(`/api/packs${id ? `?id=${id}` : ''}`, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  }).catch(() => null)
  const data = await res?.json().catch(() => null)
  if (!res?.ok || !data) throw Object.assign(new Error(data?.error || "Couldn't reach TaskReady. Please try again."), { status: res?.status })
  return data
}
