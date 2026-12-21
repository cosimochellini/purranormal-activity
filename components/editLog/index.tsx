import { IconRefresh } from '@tabler/icons-react'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import classNames from 'classnames'
import type { ChangeEvent, FormEvent } from 'react'
import { Suspense, useRef, useState } from 'react'
import { SpookyButton } from '@/components/common/SpookyButton'
import { EventImage } from '@/components/events/EventImage'
import { CONTENT_LANG, UI_CONFIG, UPLOAD_LIMITS } from '@/constants'
import type { LogWithCategories } from '@/db/schema'
import { usePartialState } from '@/hooks/state'
import {
  deleteLog as deleteLogFn,
  updateLog as updateLogFn,
  uploadCover,
} from '@/start/services/logs'
import { invalidateTags } from '@/utils/invalidation'
import { logger } from '@/utils/logger'
import { secretErrorMessage } from '@/utils/secret'
import { transitions } from '@/utils/viewTransition'
import { SpookyInput } from '../common/SpookyInput'
import { SpookyTextarea } from '../common/SpookyTextarea'
import { CategorySelector, CategorySelectorSkeleton } from './CategorySelector'

interface UpdateImageButtonProps {
  id: number
  // The upload writes to R2 *and* flips the row to `ImageGenerated`, which
  // takes it out of the cron sweeper's reach — so it is gated like every other
  // write, and the form has to hand its secret over.
  secret: string
  onSecretError: (message: string) => void
}

function UpdateImageButton({ id, secret, onSecretError }: UpdateImageButtonProps) {
  const navigate = useNavigate()
  const router = useRouter()
  const uploadImage = useServerFn(uploadCover)
  const [isLoading, setIsLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const handleClick = () => {
    // The secret field sits at the bottom of the form, below this button, so
    // an empty secret is the common mistake: catch it before opening the picker.
    if (!secret.trim()) {
      setError('Enter the secret first')
      return
    }
    setError('')
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > UPLOAD_LIMITS.MAX_BYTES) {
      setError('File is too large (max 5 MB)')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    setIsLoading(true)
    try {
      const formData = new FormData()
      formData.append('id', String(id))
      formData.append('file', file)
      formData.append('secret', secret)

      const data = await uploadImage({ data: formData })

      if (!data.success) {
        setError(data.error)
        return
      }

      await invalidateTags(router, ['logs', `log:${id}`])
      await navigate({
        to: '/$id',
        params: { id: `${id}` },
        viewTransition: true,
      })

      setError('')
    } catch (err) {
      const secretError = secretErrorMessage(err)
      if (secretError) {
        onSecretError(secretError)
      } else {
        logger.error('Failed to upload image:', err)
        setError('Failed to upload image')
      }
    } finally {
      setIsLoading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
      <button
        onClick={handleClick}
        className="absolute bottom-10 right-2 flex h-11 w-11 items-center justify-center rounded-full border border-page-edge bg-page shadow-page transition-colors duration-300 hover:bg-purple-800"
        type="button"
        aria-label="Update image"
        aria-busy={isLoading || undefined}
      >
        <IconRefresh
          aria-hidden="true"
          className={classNames('h-5 w-5 text-purple-100', { 'animate-spin': isLoading })}
        />
      </button>

      {error && (
        <p role="alert" className="rounded-md bg-red-950/60 p-3 text-sm text-red-200">
          {error}
        </p>
      )}
    </>
  )
}

interface EditLogFormProps {
  initialData: LogWithCategories
}

export function EditLogForm({ initialData }: EditLogFormProps) {
  const navigate = useNavigate()
  const router = useRouter()
  const updateLog = useServerFn(updateLogFn)
  const deleteLog = useServerFn(deleteLogFn)
  const [submitting, setSubmitting] = usePartialState({ form: false, delete: false })
  const [error, setError] = useState('')
  const [secretError, setSecretError] = useState('')
  // Deleting is final: the first press only asks for confirmation.
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [formData, setFormData] = usePartialState(() => ({ ...initialData, secret: '' }))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting({ form: true })
    setError('')
    setSecretError('')

    try {
      const { id, title, description, categories, imageDescription, secret } = formData
      const response = await updateLog({
        data: { id, title, description, categories, imageDescription, secret },
      })

      if (!response.success) {
        const errors = Object.values(response.errors ?? {}).flat()
        setError(errors[0] ?? 'Failed to update')
        return
      }

      await invalidateTags(router, ['logs', `log:${initialData.id}`])
      await navigate({
        to: '/$id',
        params: { id: `${initialData.id}` },
        viewTransition: true,
      })
    } catch (err) {
      const message = secretErrorMessage(err)
      if (message) setSecretError(message)
      else setError(err instanceof Error ? err.message : 'Failed to update')
    } finally {
      setSubmitting({ form: false })
    }
  }

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    setConfirmDelete(false)
    setSubmitting({ delete: true })
    setError('')
    setSecretError('')

    try {
      const response = await deleteLog({
        data: { id: initialData.id, secret: formData.secret },
      })

      if (!response.success) {
        setError(response.error)
        return
      }

      // Not `log:<id>`: that would re-run this page's loader on a deleted row
      // and flash the 404 before the navigation lands.
      await invalidateTags(router, ['logs'])
      await navigate({ to: '/', viewTransition: true })
    } catch (err) {
      const message = secretErrorMessage(err)
      if (message) setSecretError(message)
      else setError(err instanceof Error ? err.message : 'Failed to delete')
    } finally {
      setSubmitting({ delete: false })
    }
  }

  const styles = transitions(initialData.id)

  return (
    <>
      <div className="relative group">
        <EventImage
          log={initialData}
          className="pb-8"
          width={200}
          height={200}
          style={styles.image}
        />
        <UpdateImageButton
          id={initialData.id}
          secret={formData.secret}
          onSecretError={setSecretError}
        />
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-2xl space-y-6 p-4">
        {error && (
          <p role="alert" className="rounded-md bg-red-950/60 p-4 text-red-200">
            {error}
          </p>
        )}

        {initialData.error && (
          <div className="rounded-md bg-red-950/60 p-4 text-red-200">
            <h2 className="mb-2 font-bold">The cover spell failed</h2>
            <p className="text-sm">{initialData.error}</p>
          </div>
        )}

        <SpookyInput
          id="title"
          label="Title"
          type="text"
          lang={CONTENT_LANG}
          value={formData.title}
          onChange={(e) => setFormData({ title: e.target.value })}
          style={styles.title}
        />

        <SpookyTextarea
          id="description"
          label="Story"
          lang={CONTENT_LANG}
          value={formData.description}
          onChange={(e) => setFormData({ description: e.target.value })}
          rows={UI_CONFIG.TEXTAREA_ROWS_LARGE}
          className="min-h-[150px]"
          style={styles.description}
        />

        <div className="space-y-2">
          <SpookyTextarea
            id="imageDescription"
            label="Cover description"
            lang={CONTENT_LANG}
            value={formData.imageDescription ?? ''}
            onChange={(e) => setFormData({ imageDescription: e.target.value })}
            rows={UI_CONFIG.TEXTAREA_ROWS_LARGE}
            className="min-h-[150px]"
          />
          <p className="text-sm text-purple-200/80">Change it and save to paint a new cover.</p>
        </div>

        <Suspense fallback={<CategorySelectorSkeleton />}>
          <CategorySelector
            selected={formData.categories}
            styles={styles.categories}
            onChange={(categories) => setFormData({ categories })}
          />
        </Suspense>

        <SpookyInput
          id="secret"
          label="Secret"
          type="password"
          autoComplete="current-password"
          value={formData.secret}
          error={secretError || undefined}
          onChange={(e) => {
            setFormData({ secret: e.target.value })
            setSecretError('')
          }}
        />

        <div className="flex flex-wrap justify-end gap-4">
          {confirmDelete && (
            <SpookyButton type="button" variant="secondary" onClick={() => setConfirmDelete(false)}>
              Keep it
            </SpookyButton>
          )}
          <SpookyButton
            type="button"
            onClick={handleDelete}
            variant="danger"
            disabled={submitting.delete}
            isLoading={submitting.delete}
          >
            {confirmDelete ? 'Yes, delete forever' : 'Delete'}
          </SpookyButton>
          <SpookyButton type="submit" disabled={submitting.form} isLoading={submitting.form}>
            Save Changes
          </SpookyButton>
        </div>
        {confirmDelete && (
          <p role="alert" className="text-right text-sm text-red-200">
            This removes the event and its cover for good.
          </p>
        )}
      </form>
    </>
  )
}
