export type BackgroundPatternVariant = "topographic"

export type BackgroundTone = "neutral" | "primary" | "accent" | "muted"

export type BackgroundMask = "none" | "radial" | "top" | "bottom" | "edges"

export type BackgroundScale = "sm" | "md" | "lg"

export interface BackgroundPatternMeta {
  id: BackgroundPatternVariant
  name: string
  description: string
  defaultOpacity: number
  recommendedTone: BackgroundTone
  recommendedMask: BackgroundMask
}

export const BACKGROUND_CATALOG: BackgroundPatternMeta[] = [
  {
    id: "topographic",
    name: "Topographic Contours",
    description:
      "Layered cartographic elevation curves that bring organic structure to auth panels and heroes.",
    defaultOpacity: 0.16,
    recommendedTone: "neutral",
    recommendedMask: "edges",
  },
]

export const BACKGROUND_META_MAP: Record<
  BackgroundPatternVariant,
  BackgroundPatternMeta
> = BACKGROUND_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item
    return acc
  },
  {} as Record<BackgroundPatternVariant, BackgroundPatternMeta>
)

export const SCALE_MULTIPLIER: Record<BackgroundScale, number> = {
  sm: 0.75,
  md: 1,
  lg: 1.35,
}

export interface BackgroundToneColors {
  stroke: string
  secondaryStroke: string
  glow: string
}

const TONE_VAR_MAP: Record<BackgroundTone, BackgroundToneColors> = {
  neutral: {
    stroke: "var(--foreground)",
    secondaryStroke: "var(--muted-foreground)",
    glow: "var(--muted-foreground)",
  },
  primary: {
    stroke: "var(--primary)",
    secondaryStroke: "var(--foreground)",
    glow: "var(--primary)",
  },
  accent: {
    stroke: "var(--accent-foreground)",
    secondaryStroke: "var(--primary)",
    glow: "var(--ring)",
  },
  muted: {
    stroke: "var(--muted-foreground)",
    secondaryStroke: "var(--border)",
    glow: "var(--border)",
  },
}

export function resolveToneColors(
  tone: BackgroundTone = "neutral"
): BackgroundToneColors {
  return TONE_VAR_MAP[tone]
}

export function getMaskStyle(mask: BackgroundMask = "none"): {
  maskImage?: string
  WebkitMaskImage?: string
} {
  switch (mask) {
    case "radial": {
      const value =
        "radial-gradient(ellipse 80% 75% at 50% 50%, black 35%, transparent 100%)"
      return { maskImage: value, WebkitMaskImage: value }
    }
    case "top": {
      const value =
        "linear-gradient(to bottom, black 0%, black 42%, transparent 100%)"
      return { maskImage: value, WebkitMaskImage: value }
    }
    case "bottom": {
      const value =
        "linear-gradient(to top, black 0%, black 45%, transparent 100%)"
      return { maskImage: value, WebkitMaskImage: value }
    }
    case "edges": {
      const value =
        "radial-gradient(ellipse 92% 90% at 50% 50%, black 58%, transparent 100%)"
      return { maskImage: value, WebkitMaskImage: value }
    }
    case "none":
    default:
      return {}
  }
}

export type SvgNodeSpec = {
  tag: "path"
  d: string
  stroke?: "primary" | "secondary" | "none"
  strokeWidth?: number
  strokeOpacity?: number
}

export interface BackgroundSvgSpec {
  kind: "scene"
  viewBox: string
  preserveAspectRatio: string
  nodes: SvgNodeSpec[]
}

export function getBackgroundSvgSpec(
  _variant: BackgroundPatternVariant
): BackgroundSvgSpec {
  return {
    kind: "scene",
    viewBox: "0 0 800 600",
    preserveAspectRatio: "xMidYMid slice",
    nodes: [
      {
        tag: "path",
        d: "M -60 140 C 70 70, 180 210, 320 150 C 460 90, 560 10, 740 70 C 820 96, 860 150, 880 180",
        stroke: "primary",
        strokeWidth: 1.25,
        strokeOpacity: 0.75,
      },
      {
        tag: "path",
        d: "M -60 220 C 90 140, 200 280, 345 215 C 490 150, 585 65, 760 130 C 830 156, 865 210, 885 245",
        stroke: "primary",
        strokeWidth: 1.15,
        strokeOpacity: 0.65,
      },
      {
        tag: "path",
        d: "M -50 315 C 110 230, 230 375, 385 295 C 530 220, 615 145, 795 215 C 850 238, 875 280, 895 310",
        stroke: "secondary",
        strokeWidth: 1.1,
        strokeOpacity: 0.55,
      },
      {
        tag: "path",
        d: "M -40 420 C 140 340, 250 470, 415 395 C 570 325, 650 260, 845 335",
        stroke: "primary",
        strokeWidth: 1.2,
        strokeOpacity: 0.7,
      },
      {
        tag: "path",
        d: "M -30 520 C 165 445, 290 565, 455 495 C 615 425, 695 385, 860 455",
        stroke: "secondary",
        strokeWidth: 1.1,
        strokeOpacity: 0.5,
      },
      {
        tag: "path",
        d: "M 135 160 C 185 115, 275 130, 295 190 C 315 250, 225 300, 155 270 C 85 240, 85 205, 135 160 Z",
        stroke: "primary",
        strokeWidth: 1.35,
        strokeOpacity: 0.85,
      },
      {
        tag: "path",
        d: "M 170 180 C 202 152, 252 162, 262 198 C 272 232, 222 258, 180 240 C 140 222, 138 208, 170 180 Z",
        stroke: "primary",
        strokeWidth: 1.2,
        strokeOpacity: 0.65,
      },
      {
        tag: "path",
        d: "M 515 310 C 585 255, 700 280, 725 360 C 750 440, 645 505, 550 465 C 455 425, 445 365, 515 310 Z",
        stroke: "primary",
        strokeWidth: 1.35,
        strokeOpacity: 0.85,
      },
      {
        tag: "path",
        d: "M 555 340 C 602 302, 675 320, 688 370 C 701 420, 635 458, 575 432 C 515 406, 508 378, 555 340 Z",
        stroke: "secondary",
        strokeWidth: 1.15,
        strokeOpacity: 0.65,
      },
    ],
  }
}
