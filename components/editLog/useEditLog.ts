import { useNavigate, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import type { LogWithCategories } from '@/db/schema'
import { usePartialState } from '@/hooks/state'
import { deleteLog as deleteLogFn, updateLog as updateLogFn } from '@/start/services/logs'
import { invalidateTags } from '@/utils/invalidation'
import { secretErrorMessage } from '@/utils/secret'

export type EditLogFormData = LogWithCategories & { secret: string }

/** Saves or deletes one event, and owns what the form shows about it: progress and errors. */
export function useEditLog(logId: number) {
  const navigate = useNavigate()
  const router = useRouter()
  const updateLog = useServerFn(updateLogFn)
  const deleteLog = useServerFn(deleteLogFn)
  const [submitting, setSubmitting] = usePartialState({ form: false, delete: false })
  const [error, setError] = useState('')
  const [secretError, setSecretError] = useState('')

  const run = async (
    action: keyof typeof submitting,
    fallback: string,
    write: () => Promise<void>,
  ) => {
    setSubmitting({ [action]: true })
    setError('')
    setSecretError('')
    try {
      await write()
    } catch (err) {
      const message = secretErrorMessage(err)
      if (message) setSecretError(message)
      else setError(err instanceof Error ? err.message : fallback)
    } finally {
      setSubmitting({ [action]: false })
    }
  }

  const save = (formData: EditLogFormData) =>
    run('form', 'Failed to update', async () => {
      const { id, title, description, categories, imageDescription, secret } = formData
      const response = await updateLog({
        data: { id, title, description, categories, imageDescription, secret },
      })
      if (!response.success) {
        const errors = Object.values(response.errors ?? {}).flat()
        setError(errors[0] ?? 'Failed to update')
        return
      }

      await invalidateTags(router, ['logs', `log:${logId}`])
      await navigate({ to: '/$id', params: { id: `${logId}` }, viewTransition: true })
    })

  const remove = (secret: string) =>
    run('delete', 'Failed to delete', async () => {
      const response = await deleteLog({ data: { id: logId, secret } })
      if (!response.success) {
        setError(response.error)
        return
      }

      // Not `log:<id>`: that would re-run this page's loader on a deleted row
      // and flash the 404 before the navigation lands.
      await invalidateTags(router, ['logs'])
      await navigate({ to: '/', viewTransition: true })
    })

  return { save, remove, submitting, error, secretError, setSecretError }
}
