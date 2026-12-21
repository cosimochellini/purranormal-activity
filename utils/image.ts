type AssetLike = string | { src: string }

export function toAssetSrc(asset: AssetLike) {
  return typeof asset === 'string' ? asset : asset.src
}
