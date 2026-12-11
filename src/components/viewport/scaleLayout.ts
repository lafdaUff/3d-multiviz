import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { ModelData } from './Experience';
import type { LengthUnit, ReferenceKind } from './viewportSettings';

// Catalogue dimensions are strings in centimeters: 0 when missing or invalid
export function toMeters(cm?: string) {
    const value = parseFloat(cm ?? '');
    return value > 0 ? value / 100 : 0;
}

// Catalogue size of something on the row, in meters, centered at x
export interface RowItem {
    x: number;
    width: number;
    height: number;
    depth: number;
}

export function rowItem(model: ModelData, x: number): RowItem {
    const height = toMeters(model.dimensions?.altura);
    return {
        x,
        height,
        width: toMeters(model.dimensions?.largura) || height,
        depth: toMeters(model.dimensions?.profundidade) || height,
    };
}

export interface RowBounds {
    minX: number;
    maxX: number;
    maxHeight: number;
    maxDepth: number;
}

export function rowBounds(items: RowItem[]): RowBounds | null {
    if (items.length === 0) return null;
    return {
        minX: Math.min(...items.map(item => item.x - item.width / 2)),
        maxX: Math.max(...items.map(item => item.x + item.width / 2)),
        maxHeight: Math.max(...items.map(item => item.height)),
        maxDepth: Math.max(...items.map(item => item.depth)),
    };
}

// Real sizes, in meters, standing as shown: an ID-1 card (ISO/IEC 7810), a R$ 1 coin on its edge
// and a 350 ml can
export const REFERENCE_SIZES: Record<ReferenceKind, { width: number; height: number; depth: number }> = {
    card: { width: 0.0856, height: 0.05398, depth: 0.00076 },
    coin: { width: 0.027, height: 0.027, depth: 0.00195 },
    can: { width: 0.066, height: 0.122, depth: 0.066 },
};

// The measure each reference is known by, shown next to it
export const REFERENCE_MEASURE: Record<ReferenceKind, number> = {
    card: REFERENCE_SIZES.card.width,
    coin: REFERENCE_SIZES.coin.width,
    can: REFERENCE_SIZES.can.height,
};

// Space between the row and what sits beside or in front of it, growing with the models
export function rowGap(bounds: RowBounds | null) {
    return Math.max(0.01, (bounds?.maxHeight ?? 0) * 0.2);
}

// The reference object stands at the right end of the row
export function referenceItem(bounds: RowBounds | null, kind: ReferenceKind): RowItem {
    const size = REFERENCE_SIZES[kind];
    const right = bounds ? bounds.maxX + rowGap(bounds) : 0;
    return { x: right + size.width / 2, ...size };
}

// Tick spacing for each unit, in that unit: the first that keeps the numbers few enough is used
export interface RulerScale { label: number; mid: number; minor: number }
const RULER_SCALES: Record<LengthUnit, RulerScale[]> = {
    cm: [
        { label: 5, mid: 5, minor: 1 },
        { label: 10, mid: 5, minor: 1 },
        { label: 20, mid: 10, minor: 2 },
        { label: 50, mid: 10, minor: 5 },
        { label: 100, mid: 50, minor: 10 },
    ],
    in: [
        { label: 1, mid: 0.5, minor: 0.25 },
        { label: 2, mid: 1, minor: 0.5 },
        { label: 6, mid: 1, minor: 0.5 },
        { label: 12, mid: 6, minor: 1 },
    ],
};
const MAX_RULER_LABELS = 12;
export const UNIT_METERS: Record<LengthUnit, number> = { cm: 0.01, in: 0.0254 };
// As deep as a school ruler
export const RULER_DEPTH = 0.025;
// How far the ruler reaches past its 0 and last marks
export const RULER_MARGIN = 0.004;

export interface RulerLayout {
    // Where the 0 mark goes, in meters
    start: number;
    // Edge of the ruler nearest the models; it extends toward the camera from there
    z: number;
    unit: LengthUnit;
    scale: RulerScale;
    // From the 0 mark to the last, which is a labeled one, in the unit and in meters
    lengthUnits: number;
    length: number;
}

// The ruler lies in front of the row, from its left end to a labeled mark past its right one
export function rulerLayout(bounds: RowBounds, unit: LengthUnit): RulerLayout {
    const unitMeters = UNIT_METERS[unit];
    const spanUnits = Math.max((bounds.maxX - bounds.minX) / unitMeters, unit === 'cm' ? 10 : 4);
    const scales = RULER_SCALES[unit];
    const scale = scales.find(s => spanUnits / s.label <= MAX_RULER_LABELS) ?? scales[scales.length - 1];
    const lengthUnits = Math.ceil(spanUnits / scale.label) * scale.label;
    return {
        start: bounds.minX,
        z: bounds.maxDepth / 2 + rowGap(bounds) * 1.5,
        unit,
        scale,
        lengthUnits,
        length: lengthUnits * unitMeters,
    };
}

// Meters are only for long lengths otherwise in centimeters, as on the scale bar
type DisplayUnit = LengthUnit | 'm';

export function toUnit(meters: number, unit: DisplayUnit) {
    return unit === 'm' ? meters : unit === 'cm' ? meters * 100 : meters / 0.0254;
}

// Formats a length in meters in the given unit, with the separators of the current language
export function useFormatLength() {
    const { t, i18n } = useTranslation();
    const language = i18n.language;

    return useCallback((meters: number, unit: DisplayUnit, fractionDigits = 1) => {
        const format = new Intl.NumberFormat(language, { maximumFractionDigits: fractionDigits });
        return `${format.format(toUnit(meters, unit))} ${t(`units.${unit}`)}`;
    }, [t, language]);
}
