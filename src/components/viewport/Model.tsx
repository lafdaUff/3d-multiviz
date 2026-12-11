
import { useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { DimensionLines } from './ScaleReferences';
import { toMeters } from './scaleLayout';
import type { DimensionSettings, LengthUnit } from './viewportSettings';

// Which measure lines to draw around the model, and in which unit
export interface MeasureOptions {
    show: DimensionSettings
    unit: LengthUnit
    // The half of the model in sight in 'mode3'
    half?: 'left' | 'right'
}


interface ModelProps{
    modelLink: string
    positionMode: 'center' | 'base'
    onHover: (mesh: THREE.Object3D | null) => void
    onClick: (modelLink: string, targetPosition: THREE.Vector3) => void
    dimensions?: {
        altura: string
        largura?: string
        profundidade?: string
    }
    measure?: MeasureOptions | null
}


export default function Model({modelLink, positionMode, onHover, onClick, dimensions, measure = null} : ModelProps){
    const { scene } = useGLTF(`/modelos/${modelLink}.glb`)

    const { clonedScene, modelHeight, localBox } = useMemo(() => {
        const clone = scene.clone()

        clone.updateMatrixWorld(true)
        clone.traverse(child => {
            if (child instanceof THREE.Mesh) {
                child.userData = { link: modelLink }
                child.geometry = child.geometry.clone()
                child.geometry.applyMatrix4(child.matrixWorld)
                child.position.set(0, 0, 0)
                child.rotation.set(0, 0, 0)
                child.updateMatrix()
            }
        })

        clone.traverse(child => {
            if (!(child instanceof THREE.Mesh)) {
                child.position.set(0, 0, 0)
                child.rotation.set(0, 0, 0)
                child.updateMatrix()
            }
        })
        clone.updateMatrixWorld(true)

        const box = new THREE.Box3().setFromObject(clone)
        const height = box.max.y - box.min.y

        // Wrap in a group with origin at the bottom of the mesh
        const group = new THREE.Group()
        clone.position.y -= box.min.y  // shift clone so its bottom is at Y=0 in group space
        group.add(clone)

        group.updateMatrixWorld(true)
        const localBox = new THREE.Box3().setFromObject(group)

        return { clonedScene: group, modelHeight: height, localBox }
    }, [scene, modelLink])

    const resolvedDimensions = useMemo(() => {
        if (!dimensions?.altura) return null

        const altura = parseFloat(dimensions.altura)
        if (isNaN(altura) || altura <= 0) return null

        const largura = dimensions.largura ? parseFloat(dimensions.largura) : altura
        const profundidade = dimensions.profundidade ? parseFloat(dimensions.profundidade) : altura

        return {
            altura: isNaN(largura) || largura <= 0 ? altura : altura,
            largura: isNaN(largura) || largura <= 0 ? altura : largura,
            profundidade: isNaN(profundidade) || profundidade <= 0 ? altura : profundidade,
        }
    }, [dimensions])

    const scaleFactor = useMemo(() => {
        if (!resolvedDimensions) return 1

        const desiredHeight = resolvedDimensions.altura / 100 // cm to meters (1 unit = 1m)
        if (modelHeight <= 0) return 1

        return desiredHeight / modelHeight
    }, [modelHeight, resolvedDimensions])



    const offsetY = positionMode === 'base' ? 0 : -(modelHeight / 2) * scaleFactor

    // The model's box where it is drawn, for the measure lines beside it
    const measuredBox = useMemo(() => {
        const box = localBox.clone()
        box.min.multiplyScalar(scaleFactor)
        box.max.multiplyScalar(scaleFactor)
        return box.translate(new THREE.Vector3(0, offsetY, 0))
    }, [localBox, scaleFactor, offsetY])

    // The catalogue's measures, which the model's mesh only approximates
    const measuredValues = useMemo(() => {
        const size = measuredBox.getSize(new THREE.Vector3())
        return {
            height: toMeters(dimensions?.altura) || size.y,
            width: toMeters(dimensions?.largura) || size.x,
            depth: toMeters(dimensions?.profundidade) || size.z,
        }
    }, [measuredBox, dimensions])

    function handleClick(event: ThreeEvent<MouseEvent>) {
        event.stopPropagation()
        const box = new THREE.Box3().setFromObject(clonedScene)
        const targetPosition = box.getCenter(new THREE.Vector3())
        onClick(modelLink, targetPosition)
    }
    function handlePointerOver(event: ThreeEvent<PointerEvent>) {
        event.stopPropagation()
        onHover(event.object)
    }

    function handlePointerOut(event: ThreeEvent<PointerEvent>){
        event.stopPropagation();
        onHover(null)
    }

     return (
        <>
            <primitive
                object={clonedScene}
                scale={[scaleFactor, scaleFactor, scaleFactor]}
                position={[0, offsetY, 0]}
                onClick={handleClick}
                onPointerOver={handlePointerOver}
                onPointerOut={handlePointerOut}
            />
            {measure && <DimensionLines box={measuredBox} show={measure.show} values={measuredValues} unit={measure.unit} half={measure.half} />}
        </>
    )

}