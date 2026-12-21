import { useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CONTENT_LANG, UI_CONFIG } from '@/constants'
import { LogStatus } from '@/data/enum/logStatus'
import type { LogWithCategories } from '@/db/schema'
import Bug from '@/images/bug.jpg'
import { randomImage } from '@/images/loading'
import { publicUrl } from '@/services/imageStore'
import { toAssetSrc } from '@/utils/image'
import { logger } from '@/utils/logger'
import { randomItem } from '../../utils/random'

interface ImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  priority?: boolean
  quality?: number
}

interface EventImageProps extends ImageProps {
  log: LogWithCategories
}

const magicalTexts = [
  'Teaching AI to paint with ghost whiskers...',
  'Asking the digital spirits for kitten art...',
  'Brewing pixels in a magical cauldron...',
  'Convincing robots to draw cute paranormal cats...',
  'Summoning AI wizards for spooky artwork...',
  'Training neural networks to see ghost kitties...',
  'Mixing code with catnip for better results...',
  'Whispering sweet prompts to the AI oracle...',
  'Feeding treats to hungry image algorithms...',
  'Casting spells on silicon for mystical art...',
  'Consulting the ancient GPUs of wisdom...',
  'Bribing AI with virtual fish for cat pics...',
  'Enchanting processors with feline magic...',
  'Teaching machines the art of purranormal...',
  'Summoning digital familiars for assistance...',
]

const randomMagicalText = () => randomItem(magicalTexts)

const MagicalLoadingOverlay = () => {
  const [elapsedTime, setElapsedTime] = useState(0)
  const [magicalText, setMagicalText] = useState(randomMagicalText)

  // Timer effect for when image is being created
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedTime((prev) => prev + 1)
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  // Change magical text every 5 seconds
  useEffect(() => {
    const textInterval = setInterval(() => {
      setMagicalText(randomMagicalText())
    }, 5000)

    return () => clearInterval(textInterval)
  }, [])

  const getProgressPercentage = (seconds: number) => {
    // Progress from 0% to 100% over configured duration
    const percentage = Math.min(
      UI_CONFIG.MAX_PERCENTAGE,
      (seconds / UI_CONFIG.PROGRESS_DURATION_SECONDS) * UI_CONFIG.MAX_PERCENTAGE,
    )
    return percentage
  }

  return (
    <div className="absolute bottom-0 left-0 right-0 rounded-b-lg bg-deep-purple-900/90 p-2">
      <p role="status" className="sr-only">
        The cover is being painted. This page updates by itself.
      </p>
      {/* Magical Progress Container */}
      <div className="w-full mx-auto">
        {/* Progress Bar Background */}
        <div
          aria-hidden="true"
          className="relative h-1.5 bg-black/40 rounded-full border border-white/20 overflow-hidden mb-2"
        >
          {/* Magical Progress Fill */}
          <div
            className="h-full bg-linear-to-r from-purple-400 via-pink-400 to-blue-400 rounded-full shadow-lg transition-[width] duration-1000 ease-out relative"
            style={{ width: `${getProgressPercentage(elapsedTime)}%` }}
          >
            {/* Animated sparkles */}
            <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/30 to-transparent animate-pulse" />
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-1 bg-white rounded-full animate-ping" />
          </div>
        </div>

        {/* Magical Text */}
        <p aria-hidden="true" className="text-center text-xs font-medium text-white/90">
          {magicalText}
        </p>
      </div>
    </div>
  )
}

const fallbackImage = randomImage()

export function EventImage({ log, ...props }: Omit<EventImageProps, 'src' | 'alt'>) {
  const clickCounter = useRef(0)
  const navigate = useNavigate()

  const [imageError, setImageError] = useState(false)
  const [navError, setNavError] = useState(false)

  const { imageDescription, id, status } = log

  const image = useMemo(() => {
    if (status === LogStatus.Created) return toAssetSrc(fallbackImage)

    if (status === LogStatus.Error) return toAssetSrc(Bug)

    if (imageError) return toAssetSrc(Bug)

    return publicUrl(id)
  }, [id, imageError, status])

  const onImageError = () => {
    setImageError(true)
  }

  const onImageClick = () => {
    clickCounter.current += 1

    if (clickCounter.current >= 5) {
      navigate({
        to: '/$id/edit',
        params: { id: `${log.id}` },
        viewTransition: true,
      }).catch((error) => {
        logger.error('Failed to navigate to edit route:', error)
        setNavError(true)
      })
    }
  }

  const {
    priority,
    quality: _quality,
    loading,
    className,
    ...imageProps
  } = props as Omit<EventImageProps, 'src' | 'alt'> & { className?: string }

  const composedClassName = navError
    ? `${className ?? ''} ring-2 ring-red-500/70`.trim()
    : className

  return (
    <div className="relative" data-nav-error={navError ? 'true' : undefined}>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: hidden easter egg should only react to pointer clicks */}
      <img // react-doctor-disable-line no-noninteractive-element-interactions
        {...(imageProps as React.ImgHTMLAttributes<HTMLImageElement>)}
        src={image}
        // Only a real cover is described: the placeholder and the error image are decoration.
        alt={status === LogStatus.ImageGenerated && !imageError ? (imageDescription ?? '') : ''}
        lang={CONTENT_LANG}
        className={composedClassName}
        loading={priority ? 'eager' : loading}
        onError={onImageError}
        onClick={onImageClick}
      />

      {status === LogStatus.Created && <MagicalLoadingOverlay />}
    </div>
  )
}
