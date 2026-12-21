import LoadingImage from '@/images/loading.webp'
import { toAssetSrc } from '@/utils/image'

export function Loading({ label = 'Summoning the spirits…' }: { label?: string }) {
  const src = toAssetSrc(LoadingImage)

  return (
    <div role="status" className="flex min-h-96 flex-col items-center justify-center gap-4">
      <img
        src={src}
        alt=""
        width={140}
        height={140}
        className="h-40 w-40 animate-spin-slow rounded-full shadow-page"
      />
      <p className="text-purple-200/90">{label}</p>
    </div>
  )
}
