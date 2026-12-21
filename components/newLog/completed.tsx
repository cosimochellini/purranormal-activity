import { IconSparkles } from '@tabler/icons-react'
import { randomImage } from '@/images/insert/success'
import { toAssetSrc } from '@/utils/image'
import { useSound } from '../../hooks/useSound'
import { SpookyButtonLink } from '../common/SpookyLink'

interface CompletedSectionProps {
  logId?: number
}

const successImage = randomImage()
export function CompletedSection({ logId }: CompletedSectionProps) {
  const imageSrc = toAssetSrc(successImage)

  useSound('/sounds/magic.mp3', { autoplay: true })

  return (
    <div className="flex flex-col w-full items-center justify-center gap-4">
      <div
        role="status"
        className="rounded-lg border border-green-500/30 bg-green-950/70 px-8 py-4 text-center shadow-page"
      >
        <p className="flex items-center justify-center gap-2 font-magical text-xl">
          <IconSparkles aria-hidden="true" className="h-5 w-5 text-green-300" />
          Log saved!
          <IconSparkles aria-hidden="true" className="h-5 w-5 text-green-300" />
        </p>
        <p className="mt-1 text-sm text-green-100/90">
          The cover is being painted: it appears on the event page in a few minutes.
        </p>
      </div>

      <div className="relative w-full aspect-square max-w-3xl mx-auto rounded-lg overflow-hidden group">
        {/* Magical glow effects */}
        <div className="absolute inset-0 -m-4 animate-pulse rounded-xl bg-purple-500/10 blur-2xl" />
        <div className="absolute inset-0 -m-2 animate-pulse delay-300 rounded-xl bg-purple-600/5 blur-xl" />

        <img
          src={imageSrc}
          alt=""
          className="object-contain transition-transform duration-700 group-hover:scale-105 w-full h-full"
        />
      </div>

      <div className="flex gap-4 justify-center w-full">
        <SpookyButtonLink to="/" variant="secondary">
          Home
        </SpookyButtonLink>

        <SpookyButtonLink to="/$id" params={{ id: String(logId) }}>
          View log
        </SpookyButtonLink>
      </div>
    </div>
  )
}
