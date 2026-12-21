import { Suspense, useState } from 'react'
import { SpookyButton } from '@/components/common/SpookyButton'
import { EventImage } from '@/components/events/EventImage'
import { CONTENT_LANG, UI_CONFIG } from '@/constants'
import type { LogWithCategories } from '@/db/schema'
import { usePartialState } from '@/hooks/state'
import { transitions } from '@/utils/viewTransition'
import { SpookyInput } from '../common/SpookyInput'
import { SpookyTextarea } from '../common/SpookyTextarea'
import { CategorySelector, CategorySelectorSkeleton } from './CategorySelector'
import { UpdateImageButton } from './UpdateImageButton'
import { type EditLogFormData, useEditLog } from './useEditLog'

interface EventFieldsProps {
  formData: EditLogFormData
  setFormData: (patch: Partial<EditLogFormData>) => void
}

function EventFields({ formData, setFormData }: EventFieldsProps) {
  const styles = transitions(formData.id)

  return (
    <>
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
    </>
  )
}

interface EditActionsProps {
  submitting: { form: boolean; delete: boolean }
  onDelete: () => void
}

function EditActions({ submitting, onDelete }: EditActionsProps) {
  // Deleting is final: the first press only asks for confirmation.
  const [confirmDelete, setConfirmDelete] = useState(false)

  const handleDelete = () => {
    setConfirmDelete(!confirmDelete)
    if (confirmDelete) onDelete()
  }

  return (
    <>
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
    </>
  )
}

/** Why the last cover generation failed, as stored on the event. */
function CoverError({ message }: { message: string }) {
  return (
    <div className="rounded-md bg-red-950/60 p-4 text-red-200">
      <h2 className="mb-2 font-bold">The cover spell failed</h2>
      <p className="text-sm">{message}</p>
    </div>
  )
}

interface CoverEditorProps {
  log: LogWithCategories
  secret: string
  onSecretError: (message: string) => void
}

function CoverEditor({ log, secret, onSecretError }: CoverEditorProps) {
  return (
    <div className="relative group">
      <EventImage
        log={log}
        className="pb-8"
        width={200}
        height={200}
        style={transitions(log.id).image}
      />
      <UpdateImageButton id={log.id} secret={secret} onSecretError={onSecretError} />
    </div>
  )
}

interface EditLogFormProps {
  initialData: LogWithCategories
}

export function EditLogForm({ initialData }: EditLogFormProps) {
  const { save, remove, submitting, error, secretError, setSecretError } = useEditLog(
    initialData.id,
  )
  const [formData, setFormData] = usePartialState<EditLogFormData>(() => ({
    ...initialData,
    secret: '',
  }))

  return (
    <>
      <CoverEditor log={initialData} secret={formData.secret} onSecretError={setSecretError} />

      <form
        onSubmit={(e) => {
          e.preventDefault()
          save(formData)
        }}
        className="w-full max-w-2xl space-y-6 p-4"
      >
        {error && (
          <p role="alert" className="rounded-md bg-red-950/60 p-4 text-red-200">
            {error}
          </p>
        )}

        {initialData.error && <CoverError message={initialData.error} />}

        <EventFields formData={formData} setFormData={setFormData} />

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

        <EditActions submitting={submitting} onDelete={() => remove(formData.secret)} />
      </form>
    </>
  )
}
