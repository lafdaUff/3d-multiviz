import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { DragControls } from '@react-three/drei';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import Model, { type MeasureOptions } from './Model';
import type { ModelData } from './Experience';

// Position each model was dragged to, keyed by model link
export type DragOffsets = Record<string, [number, number, number]>;

// DragControls starts a drag after 1px of movement, and a click that ends a drag is ignored, so the
// slight wobble of an ordinary click swallowed it. Moves up to 3px are what use-gesture calls a tap.
const DRAG_CONFIG = { threshold: 4 };

interface DraggableModelProps {
    modelInfo: ModelData;
    offsets?: React.RefObject<DragOffsets>;
    onHover: (mesh: THREE.Object3D | null) => void;
    onClick: (modelLink: string, targetPosition: THREE.Vector3) => void;
    onDragStart: () => void;
    onDragEnd: () => void;
    resetToken?: number;
    measure?: MeasureOptions | null;
}

export default function DraggableModel({
    modelInfo,
    offsets,
    onHover,
    onClick,
    onDragStart,
    onDragEnd,
    resetToken = 0,
    measure = null
}: DraggableModelProps) {

    // Offset this instance was mounted with. DragControls restarts from identity on every
    // mount, so its matrix is always relative to this value and never to the stored one.
    const [mountOffset, setMountOffset] = useState<[number, number, number]>(
        () => offsets?.current[modelInfo.link] ?? [0, 0, 0]
    );
    // Owned by DragControls, which mutates it while dragging; a new instance moves the model back
    const [dragMatrix, setDragMatrix] = useState(() => new THREE.Matrix4());
    const dragPosition = useRef(new THREE.Vector3());

    const lastResetToken = useRef(resetToken);

    useEffect(() => {
        if (lastResetToken.current === resetToken) return;
        lastResetToken.current = resetToken;

        if (offsets) delete offsets.current[modelInfo.link];
        setMountOffset([0, 0, 0]);
        setDragMatrix(new THREE.Matrix4());
    }, [resetToken, offsets, modelInfo.link]);

    function handleDrag(localMatrix: THREE.Matrix4) {
        if (!offsets) return;

        dragPosition.current.setFromMatrixPosition(localMatrix);
        const [x, y, z] = mountOffset;
        offsets.current[modelInfo.link] = [
            x + dragPosition.current.x,
            y + dragPosition.current.y,
            z + dragPosition.current.z,
        ];
    }

    // The camera controls, which DragControls only turns off once the drag passes DRAG_CONFIG's threshold
    const cameraControls = useThree(state => state.controls) as { enabled: boolean } | null;
    // Whether the camera controls were on when the press began, so pointer up puts them back
    const controlsEnabledBeforePress = useRef<boolean | null>(null);

    function handlePressStart(event: ThreeEvent<PointerEvent>) {
        // R3F hands the press to every model under the pointer, front to back, and DragControls never
        // stops it, so models behind would start dragging too. This group receives it right after the
        // DragControls inside it. That DragControls has already captured the pointer, and R3F ignores
        // stopPropagation from an object that isn't capturing, so this group captures it first.
        (event.target as Element).setPointerCapture(event.pointerId);
        event.stopPropagation();

        // The camera controls listen on the same element as R3F, which was attached first, so turning
        // them off here makes them ignore this press. Otherwise they orbit through the first pixels
        // of the drag, and their damping keeps the camera turning after that.
        if (cameraControls) {
            controlsEnabledBeforePress.current = cameraControls.enabled;
            cameraControls.enabled = false;
        }
    }

    function handlePressEnd(event: ThreeEvent<PointerEvent>) {
        // Released on pointer up, like DragControls does with its own capture. While any capture is
        // left, R3F ignores stopPropagation, so the click that follows would also reach the
        // background plane behind the model, which clears the selection.
        (event.target as Element).releasePointerCapture(event.pointerId);

        if (cameraControls && controlsEnabledBeforePress.current !== null) {
            cameraControls.enabled = controlsEnabledBeforePress.current;
            controlsEnabledBeforePress.current = null;
        }
    }

    return (
        <group position={mountOffset} onPointerDown={handlePressStart} onPointerUp={handlePressEnd}>
            <DragControls
                axisLock='y'
                autoTransform={true}
                dragConfig={DRAG_CONFIG}
                matrix={dragMatrix}
                onDragStart={onDragStart}
                onDrag={handleDrag}
                onDragEnd={onDragEnd}
            >
                <Model
                    modelLink={modelInfo.link}
                    positionMode='base'
                    onHover={onHover}
                    onClick={onClick}
                    dimensions={modelInfo.dimensions}
                    measure={measure}
                />
            </DragControls>
        </group>
    );
}
