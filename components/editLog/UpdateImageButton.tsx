import { IconRefresh } from '@tabler/icons-react'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import classNames from 'classnames'
import { type ChangeEvent, useRef, useState } from 'react'
import { UPLOAD_LIMITS } from '@/constants'
import { uploadCover } from '@/start/services/logs'
import { invalidateTags } from '@/utils/invalidation'
import { logger } from '@/utils/logger'
import { secretErrorMessage } from '@/utils/secret'

interface UpdateImageButtonProps {
  id: number
  // The upload writes to R2 *and* flips the row to `ImageGenerated`, which
  // takes it out of the cron sweeper's reach — so it is gated like every other
  // write, and the form has to hand its secret over.
  secret: string
  onSecretError: (message: string) => void
}

function useUploadCover({ id, secret, onSecretError }: UpdateImageButtonProps) {
  const navigate = useNavigate()
  const router = useRouter()
  const uploadImage = useServerFn(uploadCover)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const upload = async (file: File) => {
    if (file.size > UPLOAD_LIMITS.MAX_BYTES) {
      setError('File is too large (max 5 MB)')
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
    }
  }

  return { upload, isLoading, error, setError }
}

export function UpdateImageButton({ id, secret, onSecretError }: UpdateImageButtonProps) {
  const { upload, isLoading, error, setError } = useUploadCover({ id, secret, onSecretError })
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return

    await upload(file)
    // Lets the same file be picked again after a failure.
    input.value = ''
  }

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
