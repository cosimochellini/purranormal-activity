import { IconBrandTelegram, IconCheck, IconX } from '@tabler/icons-react'
import { useServerFn } from '@tanstack/react-start'
import { type FormEvent, useState } from 'react'
import { useSound } from '@/hooks/useSound'
import { notifyLog } from '@/start/services/logs'
import type { TelegramIdResponse } from '@/types/api/telegram-id'
import { secretErrorMessage } from '@/utils/secret'
import { SpookyButton } from './SpookyButton'
import { SpookyInput } from './SpookyInput'
import { SpookyModal } from './SpookyModal'

interface SendNotificationButtonProps {
  logId: number
}

interface NotificationFormProps {
  secret: string
  error: string
  isLoading: boolean
  onSecretChange: (value: string) => void
  onSubmit: (e: FormEvent) => void
}

function NotificationForm({
  secret,
  error,
  isLoading,
  onSecretChange,
  onSubmit,
}: NotificationFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <SpookyInput
        id="notification-secret"
        label="Secret"
        type="password"
        autoComplete="current-password"
        value={secret}
        error={error || undefined}
        onChange={(e) => onSecretChange(e.target.value)}
      />
      <div className="flex justify-end">
        <SpookyButton type="submit" isLoading={isLoading} disabled={isLoading}>
          Send
        </SpookyButton>
      </div>
    </form>
  )
}

interface NotificationResultProps {
  response: TelegramIdResponse
  onClose: () => void
}

function NotificationResult({ response, onClose }: NotificationResultProps) {
  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex items-center justify-center">
        {response.success ? (
          <div className="flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 bg-green-500/20 rounded-full">
            <IconCheck className="h-6 w-6 sm:h-8 sm:w-8 text-green-400" />
          </div>
        ) : (
          <div className="flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 bg-red-500/20 rounded-full">
            <IconX className="h-6 w-6 sm:h-8 sm:w-8 text-red-400" />
          </div>
        )}
      </div>

      <div className="text-center space-y-1.5 sm:space-y-2 px-2">
        {response.success ? (
          <>
            <p className="text-green-300 font-medium text-sm sm:text-base leading-snug">
              Your paranormal event has been shared on Telegram.
            </p>
            <p className="text-purple-200/70 text-xs sm:text-sm">
              Message ID: {response.messageId}
            </p>
          </>
        ) : (
          <>
            <p className="text-red-300 font-medium text-sm sm:text-base leading-snug">
              The notification could not be sent.
            </p>
            <p className="text-purple-200/70 text-xs sm:text-sm break-words">
              {response.error || 'Unknown error occurred'}
            </p>
          </>
        )}
      </div>

      <div className="flex justify-center pt-2 sm:pt-4">
        <SpookyButton onClick={onClose} variant="primary" className="px-5 py-2 text-sm">
          Close
        </SpookyButton>
      </div>
    </div>
  )
}

/** Sends the notification and keeps its outcome. */
function useSendNotification(logId: number) {
  const sendNotification = useServerFn(notifyLog)
  const [isLoading, setIsLoading] = useState(false)
  const [secretError, setSecretError] = useState('')
  const [response, setResponse] = useState<TelegramIdResponse | null>(null)

  const { play: playMagicSound } = useSound('/sounds/magic.mp3', { volume: 0.6 })

  const send = async (secret: string) => {
    setIsLoading(true)
    setSecretError('')

    try {
      const res = await sendNotification({ data: { id: logId, secret } })
      setResponse(res)
      if (res.success) playMagicSound()
    } catch (error) {
      const message = secretErrorMessage(error)
      if (message) {
        setSecretError(message)
      } else {
        setResponse({
          success: false,
          error: error instanceof Error ? error.message : 'Failed to send notification',
        })
      }
    } finally {
      setIsLoading(false)
    }
  }

  const clearSecretError = () => setSecretError('')

  const reset = () => {
    setResponse(null)
    clearSecretError()
  }

  return { send, reset, clearSecretError, isLoading, secretError, response }
}

/**
 * Telegram fan-out for one log. Gated on the secret, so the button opens a
 * modal that asks for it first and then shows the outcome in place.
 */
export function SendNotificationButton({ logId }: SendNotificationButtonProps) {
  const [showModal, setShowModal] = useState(false)
  const { send, reset, clearSecretError, isLoading, secretError, response } =
    useSendNotification(logId)
  const [secret, setSecret] = useState('')

  const openModal = () => {
    reset()
    setShowModal(true)
  }

  const title = !response
    ? 'Send Notification'
    : response.success
      ? 'Notification Sent!'
      : 'Notification Failed'

  return (
    <>
      <SpookyButton
        onClick={openModal}
        variant="secondary"
        className="flex items-center gap-1.5 px-4 py-2 text-sm"
      >
        <div className="flex items-center gap-1.5">
          Send Notification
          <IconBrandTelegram aria-hidden="true" className="h-4 w-4" />
        </div>
      </SpookyButton>

      <SpookyModal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={title}
        className="max-w-sm sm:max-w-md"
      >
        {!response ? (
          <NotificationForm
            secret={secret}
            error={secretError}
            isLoading={isLoading}
            onSecretChange={(value) => {
              setSecret(value)
              clearSecretError()
            }}
            onSubmit={(e) => {
              e.preventDefault()
              send(secret)
            }}
          />
        ) : (
          <NotificationResult response={response} onClose={() => setShowModal(false)} />
        )}
      </SpookyModal>
    </>
  )
}
