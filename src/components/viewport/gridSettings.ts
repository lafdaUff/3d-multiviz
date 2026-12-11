export interface GridSettings {
    visible: boolean;
    // Side of each cell, in meters, the unit the models are scaled to
    size: number;
}

export const GRID_SIZES = [
    { value: 0.01, label: '1 cm' },
    { value: 0.05, label: '5 cm' },
    { value: 0.1, label: '10 cm' },
    { value: 0.5, label: '50 cm' },
    { value: 1, label: '1 m' },
];

export const DEFAULT_GRID: GridSettings = { visible: true, size: 1 };
