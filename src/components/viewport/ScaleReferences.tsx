import { useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import { useTranslation } from 'react-i18next';
import {
    REFERENCE_MEASURE, REFERENCE_SIZES, RULER_DEPTH, RULER_MARGIN, UNIT_METERS, useFormatLength, type RulerLayout,
} from './scaleLayout';
import type { DimensionSettings, LengthUnit, ReferenceKind } from './viewportSettings';

type Point = [number, number, number];

// Scale references are only looked at: clicks and drags go through them to the scene
const noRaycast = () => null;

// A DOM label pinned to a point of the scene. z-index 0 keeps it under the viewport's buttons
// and panels, and it lets the pointer through to the canvas
function ScaleLabel({ position, children, plain = false }: { position: Point; children: React.ReactNode; plain?: boolean }) {
    return (
        <Html position={position} center zIndexRange={[0, 0]} pointerEvents="none">
            <span className={`scale-label${plain ? ' plain' : ''}`}>{children}</span>
        </Html>
    );
}

interface RulerProps {
    layout: RulerLayout;
    // Height of the floor it lies on
    y: number;
}

export function Ruler({ layout, y }: RulerProps) {
    const { t, i18n } = useTranslation();
    const { start, z, unit, length } = layout;

    const { ticks, labels } = useMemo(() => {
        const { scale, lengthUnits } = layout;
        const unitMeters = UNIT_METERS[unit];
        const count = Math.round(lengthUnits / scale.minor);
        const midEvery = Math.round(scale.mid / scale.minor);
        const labelEvery = Math.round(scale.label / scale.minor);

        const ticks: Point[] = [];
        const labels: { x: number; value: number; last: boolean }[] = [];
        for (let i = 0; i <= count; i++) {
            const x = start + i * scale.minor * unitMeters;
            const isLabel = i % labelEvery === 0;
            const tick = RULER_DEPTH * (isLabel ? 0.5 : i % midEvery === 0 ? 0.36 : 0.2);
            ticks.push([x, 0, z], [x, 0, z + tick]);
            if (isLabel) labels.push({ x, value: i * scale.minor, last: i === count });
        }
        return { ticks, labels };
    }, [layout, start, z, unit]);

    const left = start - RULER_MARGIN;
    const right = start + length + RULER_MARGIN;
    const outline: Point[] = [[left, 0, z], [right, 0, z], [right, 0, z + RULER_DEPTH], [left, 0, z + RULER_DEPTH], [left, 0, z]];
    const format = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 });

    return (
        // Just above the floor, so it never flickers against the grid
        <group position={[0, y + 0.0004, 0]}>
            <mesh
                position={[(left + right) / 2, -0.0002, z + RULER_DEPTH / 2]}
                rotation={[-Math.PI / 2, 0, 0]}
                raycast={noRaycast}
                renderOrder={1}
            >
                <planeGeometry args={[right - left, RULER_DEPTH]} />
                <meshBasicMaterial color="#0c0c0c" transparent opacity={0.8} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
            <Line points={outline} color="#ffffff" lineWidth={1} transparent opacity={0.5} raycast={noRaycast} />
            <Line points={ticks} segments color="#ffffff" lineWidth={1.2} raycast={noRaycast} />
            {labels.map(({ x, value, last }) => (
                <ScaleLabel key={x} position={[x, 0, z + RULER_DEPTH * 0.78]} plain>
                    {format.format(value)}{last && ` ${t(`units.${unit}`)}`}
                </ScaleLabel>
            ))}
        </group>
    );
}

// Rounded rectangle standing on y = 0, centered on x
function roundedRect(width: number, height: number, radius: number) {
    const shape = new THREE.Shape();
    const x0 = -width / 2, x1 = width / 2, y0 = 0, y1 = height;
    shape.moveTo(x0 + radius, y0);
    shape.lineTo(x1 - radius, y0);
    shape.quadraticCurveTo(x1, y0, x1, y0 + radius);
    shape.lineTo(x1, y1 - radius);
    shape.quadraticCurveTo(x1, y1, x1 - radius, y1);
    shape.lineTo(x0 + radius, y1);
    shape.quadraticCurveTo(x0, y1, x0, y1 - radius);
    shape.lineTo(x0, y0 + radius);
    shape.quadraticCurveTo(x0, y0, x0 + radius, y0);
    return shape;
}

// Outline of a 350 ml can, from the axis outward, bottom to top
const CAN_PROFILE = [
    [0, 0], [0.026, 0], [0.0305, 0.0035], [0.0331, 0.012], [0.0331, 0.108],
    [0.0285, 0.1175], [0.027, 0.1205], [0.027, 0.122], [0, 0.122],
].map(([r, y]) => new THREE.Vector2(r, y));

function Card() {
    const { width, height, depth } = REFERENCE_SIZES.card;
    const body = useMemo(() => {
        const geometry = new THREE.ExtrudeGeometry(roundedRect(width, height, 0.00318), { depth, bevelEnabled: false });
        geometry.translate(0, 0, -depth / 2);
        return geometry;
    }, [width, height, depth]);
    const chip = useMemo(() => new THREE.ShapeGeometry(roundedRect(0.0115, 0.009, 0.0012)), []);

    return (
        <group>
            <mesh geometry={body} raycast={noRaycast}>
                <meshStandardMaterial color="#2b4a7e" roughness={0.5} />
            </mesh>
            {/* The contact chip, where it sits on a real card */}
            <mesh geometry={chip} position={[-width / 2 + 0.0103 + 0.0115 / 2, height / 2 - 0.0045, depth / 2 + 0.00005]} raycast={noRaycast}>
                <meshStandardMaterial color="#c9a94a" metalness={0.4} roughness={0.35} />
            </mesh>
        </group>
    );
}

function Coin() {
    const { width, depth } = REFERENCE_SIZES.coin;
    const radius = width / 2;
    return (
        // On its edge, face to the camera: a gold ring around a silver core
        <group position={[0, radius, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh raycast={noRaycast}>
                <cylinderGeometry args={[radius, radius, depth, 48]} />
                <meshStandardMaterial color="#c9a227" metalness={0.35} roughness={0.4} />
            </mesh>
            <mesh raycast={noRaycast}>
                <cylinderGeometry args={[0.0099, 0.0099, depth * 1.1, 48]} />
                <meshStandardMaterial color="#c3c7cc" metalness={0.35} roughness={0.4} />
            </mesh>
        </group>
    );
}

function Can() {
    return (
        <mesh raycast={noRaycast}>
            <latheGeometry args={[CAN_PROFILE, 48]} />
            <meshStandardMaterial color="#c7ccd2" metalness={0.3} roughness={0.35} />
        </mesh>
    );
}

const REFERENCE_MODELS: Record<ReferenceKind, () => React.ReactElement> = { card: Card, coin: Coin, can: Can };

// A familiar object at its real size. It stands on y = 0, or is centered on it when the models are
export function ReferenceObject({ kind, centered = false }: { kind: ReferenceKind; centered?: boolean }) {
    const Shape = REFERENCE_MODELS[kind];
    return (
        <group position={[0, centered ? -REFERENCE_SIZES[kind].height / 2 : 0, 0]}>
            <Shape />
        </group>
    );
}

export function ReferenceLabel({ kind, y, unit }: { kind: ReferenceKind; y: number; unit: LengthUnit }) {
    const { t } = useTranslation();
    const formatLength = useFormatLength();
    return (
        <ScaleLabel position={[0, y + 0.008, 0]}>
            {t(`scale.reference.${kind}`)} · {formatLength(REFERENCE_MEASURE[kind], unit)}
        </ScaleLabel>
    );
}

interface DimensionLinesProps {
    // The model's bounding box, in the space this is drawn in
    box: THREE.Box3;
    show: DimensionSettings;
    // The lengths written on the lines, in meters
    values: { height: number; width: number; depth: number };
    unit: LengthUnit;
    // The half of the model in sight in 'mode3', where the other side covers the rest
    half?: 'left' | 'right';
}

// Measure lines around a model, as on a technical drawing: height up its front right corner,
// width along its front and depth along its right side, the last two on the floor. With only
// one half in sight they go on that half's side, and the width is written in its middle
export function DimensionLines({ box, show, values, unit, half }: DimensionLinesProps) {
    const formatLength = useFormatLength();
    const { min, max } = box;
    const size = box.getSize(new THREE.Vector3());
    const offset = Math.max(0.004, Math.max(size.x, size.y, size.z) * 0.1);
    const tick = offset * 0.35;

    const sideX = half === 'left' ? min.x - offset : max.x + offset;
    const heightX = sideX;
    const widthZ = max.z + offset;
    const depthX = sideX;
    const widthLabelX = half === 'left' ? (3 * min.x + max.x) / 4
        : half === 'right' ? (min.x + 3 * max.x) / 4
        : (min.x + max.x) / 2;

    const heightLine: Point[] = [
        [heightX, min.y, max.z], [heightX, max.y, max.z],
        [heightX - tick, min.y, max.z], [heightX + tick, min.y, max.z],
        [heightX - tick, max.y, max.z], [heightX + tick, max.y, max.z],
    ];
    // The ticks of the floor lines rise from it, since below the floor is out of sight
    const widthLine: Point[] = [
        [min.x, min.y, widthZ], [max.x, min.y, widthZ],
        [min.x, min.y, widthZ], [min.x, min.y + tick * 2, widthZ],
        [max.x, min.y, widthZ], [max.x, min.y + tick * 2, widthZ],
    ];
    const depthLine: Point[] = [
        [depthX, min.y, min.z], [depthX, min.y, max.z],
        [depthX, min.y, min.z], [depthX, min.y + tick * 2, min.z],
        [depthX, min.y, max.z], [depthX, min.y + tick * 2, max.z],
    ];

    return (
        <group>
            {show.height && (
                <>
                    <Line points={heightLine} segments color="#ffffff" lineWidth={1.5} raycast={noRaycast} />
                    <ScaleLabel position={[heightX, (min.y + max.y) / 2, max.z]}>{formatLength(values.height, unit)}</ScaleLabel>
                </>
            )}
            {show.width && (
                <>
                    <Line points={widthLine} segments color="#ffffff" lineWidth={1.5} raycast={noRaycast} />
                    <ScaleLabel position={[widthLabelX, min.y, widthZ]}>{formatLength(values.width, unit)}</ScaleLabel>
                </>
            )}
            {show.depth && (
                <>
                    <Line points={depthLine} segments color="#ffffff" lineWidth={1.5} raycast={noRaycast} />
                    <ScaleLabel position={[depthX, min.y, (min.z + max.z) / 2]}>{formatLength(values.depth, unit)}</ScaleLabel>
                </>
            )}
        </group>
    );
}
