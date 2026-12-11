export type LengthUnit = 'cm' | 'in';
export type ReferenceKind = 'card' | 'coin' | 'can';

export interface GridSettings {
    visible: boolean;
    // Side of each cell, in meters, the unit the models are scaled to
    size: number;
}

export interface DimensionSettings {
    visible: boolean;
    height: boolean;
    width: boolean;
    depth: boolean;
}

export interface ScaleSettings {
    // Shared by every reference that shows a length, so they never disagree
    unit: LengthUnit;
    ruler: boolean;
    dimensions: DimensionSettings;
    reference: { visible: boolean; kind: ReferenceKind };
    bar: boolean;
}

export interface ViewportSettings {
    grid: GridSettings;
    scale: ScaleSettings;
}

export const GRID_SIZES = [
    { value: 0.01, label: '1 cm' },
    { value: 0.05, label: '5 cm' },
    { value: 0.1, label: '10 cm' },
    { value: 0.5, label: '50 cm' },
    { value: 1, label: '1 m' },
];

export const DEFAULT_SETTINGS: ViewportSettings = {
    grid: { visible: true, size: 1 },
    scale: {
        unit: 'cm',
        ruler: true,
        dimensions: { visible: false, height: true, width: true, depth: true },
        reference: { visible: false, kind: 'card' },
        bar: false,
    },
};
