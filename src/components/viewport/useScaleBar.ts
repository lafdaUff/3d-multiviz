import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useFormatLength } from './scaleLayout';
import type { LengthUnit } from './viewportSettings';

const MAX_WIDTH = 140;

function niceBelow(value: number) {
    const power = 10 ** Math.floor(Math.log10(value));
    const leading = value / power;
    return (leading >= 5 ? 5 : leading >= 2 ? 2 : 1) * power;
}

export function useScaleBar(
    bar: React.RefObject<HTMLDivElement | null> | undefined,
    controls: React.RefObject<OrbitControlsImpl | null>,
    unit: LengthUnit
) {
    const formatLength = useFormatLength();
    const shown = useRef('');

    useFrame(({ camera, size }) => {
        const element = bar?.current;
        const target = controls.current?.target;
        if (!element || !target || !size.height) return;

        const distance = camera.position.distanceTo(target);
        if (!distance) return;
        const fov = THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov);
        const pixelsPerMeter = size.height / (2 * distance * Math.tan(fov / 2));

        const maxWidth = Math.min(MAX_WIDTH, size.width * 0.2);
        const unitMeters = unit === 'cm' ? 0.01 : 0.0254;
        const length = niceBelow(maxWidth / pixelsPerMeter / unitMeters) * unitMeters;
        const width = Math.round(length * pixelsPerMeter);
        const text = unit === 'cm' && length >= 1 ? formatLength(length, 'm', 2) : formatLength(length, unit, 2);

        const key = `${width}|${text}`;
        if (shown.current === key && element.style.visibility === 'visible') return;
        shown.current = key;

        const label = element.querySelector<HTMLElement>('.scale-bar-label');
        const line = element.querySelector<HTMLElement>('.scale-bar-line');
        if (label) label.textContent = text;
        if (line) line.style.width = `${width}px`;
        element.style.visibility = 'visible';
    });
}
