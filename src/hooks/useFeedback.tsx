import { useEffect, useState } from 'react'

export function useFeedback() {
  const [notice, notify] = useState<{ message: string; error?: boolean } | null>(null)

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => notify(null), 2000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const feedback = notice && (
    <div role={notice.error ? 'alert' : 'status'} className="pointer-events-none fixed inset-x-4 top-4 z-50 flex justify-center">
      <div className={`rounded-xl px-4 py-3 text-center text-sm font-medium text-white shadow-lg ${notice.error ? 'bg-red-700' : 'bg-green-800'}`}>
        {notice.message}
      </div>
    </div>
  )
  return { feedback, notify }
}
