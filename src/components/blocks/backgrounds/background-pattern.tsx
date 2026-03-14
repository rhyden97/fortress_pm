import * as React from "react"

import { cn } from "@/lib/utils"
import {
  BACKGROUND_META_MAP,
  getBackgroundSvgSpec,
  getMaskStyle,
  resolveToneColors,
  SCALE_MULTIPLIER,
  type BackgroundMask,
  type BackgroundPatternVariant,
  type BackgroundScale,
  type BackgroundTone,
  type BackgroundToneColors,
} from "@/components/blocks/backgrounds/patterns"

export interface BackgroundPatternProps {
  variant?: BackgroundPatternVariant
  tone?: BackgroundTone
  mask?: BackgroundMask
  scale?: BackgroundScale
  opacity?: number
  className?: string
  style?: React.CSSProperties
}

function resolveSvgColor(
  ref: "primary" | "secondary" | "none" | undefined,
  colors: BackgroundToneColors
): string {
  if (ref === "primary") return colors.stroke
  if (ref === "secondary") return colors.secondaryStroke
  return "none"
}

export function BackgroundPattern({
  variant = "topographic",
  tone,
  mask,
  scale = "md",
  opacity,
  className,
  style,
}: BackgroundPatternProps) {
  const rawId = React.useId()
  const idPrefix = React.useMemo(
    () => `kanna-bg-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`,
    [rawId]
  )

  const meta = BACKGROUND_META_MAP[variant]
  const resolvedTone = tone ?? meta.recommendedTone
  const resolvedMask = mask ?? meta.recommendedMask
  const resolvedOpacity = opacity ?? meta.defaultOpacity
  const scaleFactor = SCALE_MULTIPLIER[scale]
  const colors = resolveToneColors(resolvedTone)
  const spec = getBackgroundSvgSpec(variant)
  const maskStyle = getMaskStyle(resolvedMask)

  return (
    <div
      aria-hidden="true"
      data-slot="background-pattern"
      data-variant={variant}
      data-tone={resolvedTone}
      data-mask={resolvedMask}
      data-scale={scale}
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden select-none",
        className
      )}
      style={{
        ...maskStyle,
        ...style,
      }}
    >
      <svg
        className="size-full"
        xmlns="http://www.w3.org/2000/svg"
        viewBox={spec.viewBox}
        preserveAspectRatio={spec.preserveAspectRatio}
        style={{
          opacity: resolvedOpacity,
          transform: scaleFactor !== 1 ? `scale(${scaleFactor})` : undefined,
        }}
      >
        {spec.nodes.map((node, index) => (
          <path
            key={`${idPrefix}-${index}`}
            d={node.d}
            fill="none"
            stroke={resolveSvgColor(node.stroke, colors)}
            strokeWidth={node.strokeWidth}
            strokeOpacity={node.strokeOpacity}
          />
        ))}
      </svg>
    </div>
  )
}
