import { useNavigate } from '@tanstack/react-router'
import { useMemo, useRef, useState } from 'react'
import { CONTENT_LANG } from '@/constants'
import { LogStatus } from '@/data/enum/logStatus'
import type { LogWithCategories } from '@/db/schema'
import Bug from '@/images/bug.jpg'
import { randomImage } from '@/images/loading'
import { publicUrl } from '@/services/imageStore'
import { toAssetSrc } from '@/utils/image'
import { logger } from '@/utils/logger'
import { MagicalLoadingOverlay } from './MagicalLoadingOverlay'

interface ImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  priority?: boolean
  quality?: number
}

interface EventImageProps extends ImageProps {
  log: LogWithCategories
}

const fallbackImage = randomImage()

/** Easter egg: the fifth click on a cover opens its edit page. */
function useEditShortcut(id: number) {
  const clickCounter = useRef(0)
  const navigate = useNavigate()
  const [navError, setNavError] = useState(false)

  const onImageClick = () => {
    clickCounter.current += 1

    if (clickCounter.current >= 5) {
      navigate({
        to: '/$id/edit',
        params: { id: `${id}` },
        viewTransition: true,
      }).catch((error) => {
        logger.error('Failed to navigate to edit route:', error)
        setNavError(true)
      })
    }
  }

  return { onImageClick, navError }
}

export function EventImage({ log, ...props }: Omit<EventImageProps, 'src' | 'alt'>) {
  const [imageError, setImageError] = useState(false)
  const { onImageClick, navError } = useEditShortcut(log.id)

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
