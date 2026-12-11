import { useMemo, useState, useRef, useEffect, useCallback, Suspense } from 'react';
import * as THREE from 'three';
import { Grid, OrbitControls } from '@react-three/drei';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { EffectComposer, Outline } from '@react-three/postprocessing';
import { useThree, useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import Model from './Model';
import DraggableModel, { type DragOffsets } from './DraggableModel';
import { RotationGesture, RotationGroup } from './RotationControls';
import { ReferenceLabel, ReferenceObject, Ruler } from './ScaleReferences';
import { RULER_DEPTH, RULER_MARGIN, referenceItem, rowBounds, rowItem, rulerLayout } from './scaleLayout';
import { useScaleBar } from './useScaleBar';
import { DEFAULT_SETTINGS, type ViewportSettings } from './viewportSettings';
import data from '../../data/database.json' with { type: 'json' }; 

export interface ModelData {
  nome: string;
  link: string;
  thumb: string;
  descricao?: string;
  customdata?: Array<Record<string, unknown>>;
  dimensions?: {
    altura: string;
    largura?: string;
    profundidade?: string;
  };
}

interface ExperienceProps {
  onObjectSelect: (data: ModelData | null) => void;
  currentObjects?: ModelData[];
  // Models the camera frames, when not only those shown: in 'mode3' both sides share one camera
  frameObjects?: ModelData[];
  cameraLock?: boolean;
  syncedCameraRef?: React.RefObject<OrbitControlsImpl | null> | null;
  isMaster?: boolean;
  // The half of the view this scene shows in 'mode3', whose middle the other side covers
  splitSide?: 'left' | 'right';
  resetToken?: number;
  onViewChange?: (changed: boolean) => void;
  onHoverChange?: (hovered: boolean) => void;
  selectedLink?: string | null;
  dragOffsets?: React.RefObject<DragOffsets>;
  settings?: ViewportSettings;
  // The scale bar this scene keeps up to date, when it is the one whose camera the others follow
  scaleBar?: React.RefObject<HTMLDivElement | null>;
}

function useRadialGradientBackground(color1: string, color2: string) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    const gradient = ctx.createRadialGradient(256, 256, 50, 256, 256, 256);
    gradient.addColorStop(0, color1);
    gradient.addColorStop(1, color2);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 512);
    const bgTexture = new THREE.CanvasTexture(canvas);
    bgTexture.colorSpace = THREE.SRGBColorSpace;
    return bgTexture;
  }, [color1, color2]);

  return texture;
}

export function Experience({ 
  onObjectSelect, 
  currentObjects = [], 
  frameObjects = currentObjects,
  cameraLock = false,
  syncedCameraRef,
  isMaster = false,
  splitSide,
  resetToken = 0,
  onViewChange,
  onHoverChange,
  selectedLink = null,
  dragOffsets,
  settings = DEFAULT_SETTINGS,
  scaleBar
}: ExperienceProps) {
  const { camera, scene } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [hoveredObject, setHoveredObject] = useState<THREE.Object3D | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const rotationTarget = useRef<[number, number, number]>([0, 0, 0]);
  const hasRotated = useRef(false);
  const isViewChanged = useRef(false);

  // Whether the controls should respond outside a focus animation: in 'mode3' only the master camera moves.
  // Kept in a ref so an animation that ends after the master changed restores the current value
  const controlsEnabled = isMaster || !syncedCameraRef;
  const controlsEnabledRef = useRef(controlsEnabled);
  controlsEnabledRef.current = controlsEnabled;

  const restoreControls = useCallback(() => {
    if (controlsRef.current) controlsRef.current.enabled = controlsEnabledRef.current;
  }, []);

  const handleHover = useCallback((mesh: THREE.Object3D | null) => {
    setHoveredObject(mesh);
    onHoverChange?.(mesh !== null);
  }, [onHoverChange]);

  // Meshes of the model whose metadata is open, so its outline stays visible
  const [selectedMeshes, setSelectedMeshes] = useState<THREE.Object3D[]>([]);

  // Each wrapper renders its own Model instance, so changing mode rebuilds the meshes
  const modelTreeKey = cameraLock ? 'rotation' : syncedCameraRef ? 'synced' : 'drag';

  useEffect(() => {
    if (!selectedLink || !currentObjects.some(obj => obj.link === selectedLink)) {
      setSelectedMeshes(prev => (prev.length === 0 ? prev : []));
      return;
    }

    const meshes: THREE.Object3D[] = [];
    scene.traverse(child => {
      if (child instanceof THREE.Mesh && child.userData.link === selectedLink) {
        meshes.push(child);
      }
    });
    setSelectedMeshes(meshes);
  }, [selectedLink, scene, currentObjects, modelTreeKey]);

  const outlinedObjects = useMemo(() => {
    if (!hoveredObject) return selectedMeshes;
    if (selectedMeshes.includes(hoveredObject)) return selectedMeshes;
    return [...selectedMeshes, hoveredObject];
  }, [selectedMeshes, hoveredObject]);

  const markViewChanged = useCallback(() => {
    if (isViewChanged.current) return;
    isViewChanged.current = true;
    onViewChange?.(true);
  }, [onViewChange]);

  // Cores para o fundo
  const bgColor = useRadialGradientBackground('#2b2b2b', '#1c1c1c');

  // Compute proportional X positions based on each object's scaled size
  const objectPositions = useMemo(() => {
    const sizes = currentObjects.map(obj => {
      if (obj.dimensions?.largura) {
        const w = parseFloat(obj.dimensions.largura) / 100;
        if (!isNaN(w) && w > 0) return w;
      }
      if (obj.dimensions?.altura) {
        const h = parseFloat(obj.dimensions.altura) / 100;
        if (!isNaN(h) && h > 0) return h;
      }
      return 1; // default for objects without dimensions
    });

    const positions: number[] = [];
    let currentX = 0;

    for (let i = 0; i < sizes.length; i++) {
      if (i === 0) {
        positions.push(0);
      } else {
        const gap = (sizes[i - 1] + sizes[i]) * 0.4;
        currentX += sizes[i - 1] / 2 + gap + sizes[i] / 2;
        positions.push(currentX);
      }
    }

    return positions;
  }, [currentObjects]);

  const { grid, scale } = settings;

  // The framed models where they stand. In 'mode3' each side shows one of them, at the origin
  const frameItems = useMemo(() => frameObjects.map(object => {
    const index = currentObjects.indexOf(object);
    return rowItem(object, index >= 0 ? objectPositions[index] ?? 0 : 0);
  }), [frameObjects, currentObjects, objectPositions]);

  // Everything standing in the row, the reference object included, which the camera frames
  // and the ruler covers
  const { reference, sceneBounds } = useMemo(() => {
    const reference = scale.reference.visible && frameItems.length > 0
      ? referenceItem(rowBounds(frameItems), scale.reference.kind)
      : null;
    return { reference, sceneBounds: rowBounds(reference ? [...frameItems, reference] : frameItems) };
  }, [frameItems, scale.reference.visible, scale.reference.kind]);

  const ruler = useMemo(
    () => scale.ruler && sceneBounds && frameItems.length > 0 ? rulerLayout(sceneBounds, scale.unit) : null,
    [scale.ruler, scale.unit, sceneBounds, frameItems.length]
  );

  // Models stand on the floor, except with the camera locked, where each is centered on y = 0
  const floorY = cameraLock ? -(sceneBounds?.maxHeight ?? 0) / 2 : 0;

  // In 'mode3' the other side covers each model's half nearest the middle, so the lines go on the
  // outer one
  const measure = useMemo(
    () => scale.dimensions.visible ? { show: scale.dimensions, unit: scale.unit, half: splitSide } : null,
    [scale.dimensions, scale.unit, splitSide]
  );

  if (syncedCameraRef && controlsRef.current) {
      if (isMaster) {
        
        syncedCameraRef.current = controlsRef.current;
      }
    }

  useFrame(() => {
    if (syncedCameraRef?.current && !isMaster && controlsRef.current) {
      const masterControls = syncedCameraRef.current;
      
      
      camera.position.copy(masterControls.object.position);
      camera.quaternion.copy(masterControls.object.quaternion);
      controlsRef.current.target.copy(masterControls.target);
      controlsRef.current.update();
    }
  });

  // Função para focar na câmera
  const focusOnObject = (modelData: ModelData, position: THREE.Vector3) => {
    onObjectSelect(modelData);

    // With the camera locked the framing is fixed, so only the metadata is shown
    if (!controlsRef.current || cameraLock) return;

    // Focusing moves the camera, so the view can be reset afterwards
    markViewChanged();

    gsap.killTweensOf([controlsRef.current.target, camera.position]);


    controlsRef.current.enabled = false;

    gsap.to(controlsRef.current.target, {
      duration: 0.4,
      ease: 'power1.in',
      x: position.x,
      y: position.y,
      z: position.z,
      onUpdate: () => controlsRef.current?.update(),
    });
    
    let distance = 1.5;
    if (modelData.dimensions?.altura) {
      const heightM = parseFloat(modelData.dimensions.altura) / 100;
      if (!isNaN(heightM) && heightM > 0) {
        distance = heightM + 0.08;
      }
    }
    gsap.to(camera.position, {
      duration: 0.8,
      ease: 'power2.inOut',
      x: position.x,
      y: position.y + distance * 0.5,
      z: position.z + distance,
      onUpdate: () => controlsRef.current?.update(),
      onComplete: restoreControls,
    });
  };

  
  const clearSelection = () => {
    onObjectSelect(null);
    
    
    if (controlsRef.current) {
      // Killing the focus animation skips its onComplete, so the controls are restored here
      gsap.killTweensOf([controlsRef.current.target, camera.position]);
      restoreControls();
    }
  };

  
  const handleModelClick = (modelLink: string, targetPosition: THREE.Vector3) => {
    if (isDragging || hasRotated.current) return;
    
    const modelData = data.find(item => item.link === modelLink);
    if (modelData) {
      focusOnObject(modelData, targetPosition);
    }
  };
  

  const handleBackgroundClick = () => {
    if (hasRotated.current) return;
    clearSelection();
  };

  const fitCameraToObjects = useCallback(() => {
    if (!controlsRef.current) return;

    const effectiveHeight = sceneBounds && sceneBounds.maxHeight > 0 ? sceneBounds.maxHeight : 1;
    const maxDepth = sceneBounds?.maxDepth ?? 0;
    // In 'mode3' both models stand at the origin, where the sides meet, so the view stays centered
    // on it and widens to whatever stands beside them, as the reference object does
    const centerX = !sceneBounds || syncedCameraRef ? 0 : (sceneBounds.minX + sceneBounds.maxX) / 2;
    // The width the view must show, centered where it is, to take in what spans from left to right
    const widthAround = (left: number, right: number) => 2 * Math.max(centerX - left, right - centerX);

    const perspCam = camera as THREE.PerspectiveCamera;
    const tanHalfFov = Math.tan(perspCam.fov * (Math.PI / 180) / 2);
    const aspect = perspCam.aspect || 1;
    // Distance at which a width fills the view, but for some room on both sides
    const fitWidth = (width: number, padding: number) => (width * padding) / (2 * tanHalfFov * aspect);

    // Distances that fit the tallest model vertically and the whole row horizontally (with padding),
    // both to the middle of the models, whose front is half a depth closer to the camera
    const distForHeight = (effectiveHeight * 2.2) / (2 * tanHalfFov);
    const rowWidth = sceneBounds ? widthAround(sceneBounds.minX, sceneBounds.maxX) : 0;
    let distance = Math.max(distForHeight, fitWidth(rowWidth, 1.5)) + maxDepth / 2;
    // The ruler lies nearer the camera than the models, and may reach past them to its last mark,
    // so on narrow screens it can be what sets the distance
    if (ruler) {
      const rulerWidth = widthAround(ruler.start - RULER_MARGIN, ruler.start + ruler.length + RULER_MARGIN);
      distance = Math.max(distance, fitWidth(rulerWidth, 1.25) + ruler.z + RULER_DEPTH);
    }

    // Models stand on the floor, except with the camera locked, where they are centered on it
    const targetY = cameraLock ? 0 : effectiveHeight / 2;

    camera.position.set(centerX, targetY + effectiveHeight * 0.5, distance);
    controlsRef.current.target.set(centerX, targetY, 0);
    controlsRef.current.update();
  }, [camera, cameraLock, sceneBounds, syncedCameraRef, ruler]);

  useEffect(() => {
    if (!cameraLock) return;
    fitCameraToObjects();
  }, [cameraLock, fitCameraToObjects]);

  const handleCameraStart = useCallback(() => {
    markViewChanged();
  }, [markViewChanged]);

  const resetView = useRef<() => void>(undefined);
  resetView.current = () => {
    rotationTarget.current = [0, 0, 0];
    isViewChanged.current = false;
    onViewChange?.(false);

    if (controlsRef.current) {
      gsap.killTweensOf([controlsRef.current.target, camera.position]);
      restoreControls();
    }
    fitCameraToObjects();
  };

  useEffect(() => {
    resetView.current?.();
  }, [resetToken]);

  // A newly added model reframes the camera around all of them, as the reset view button does.
  // Mounting is already covered by the effect above, so the links start as the current ones.
  const framedLinks = useRef(new Set(frameObjects.map(object => object.link)));
  useEffect(() => {
    const links = new Set(frameObjects.map(object => object.link));
    const hasNewModel = [...links].some(link => !framedLinks.current.has(link));
    framedLinks.current = links;
    if (hasNewModel) resetView.current?.();
  }, [frameObjects]);

  // Showing or changing the reference object or the ruler reframes the camera to fit them in,
  // unless the view was moved by hand, which is left where it is
  const framingKey = `${reference ? scale.reference.kind : 'none'} ${ruler ? ruler.unit : 'none'}`;
  const framedKey = useRef(framingKey);
  useEffect(() => {
    if (framedKey.current === framingKey) return;
    framedKey.current = framingKey;
    if (!isViewChanged.current) fitCameraToObjects();
  }, [framingKey, fitCameraToObjects]);

  // In 'mode3' every side's camera follows the master's, so its scene alone sets the scale bar
  useScaleBar(!syncedCameraRef || isMaster ? scaleBar : undefined, controlsRef, scale.unit);

  return (
    <>
      <primitive object={bgColor} attach="background" />
      
      {/* Luzes */}
      <ambientLight intensity={5} />
      <directionalLight position={[5, 10, 7.5]} intensity={2} />

      {/* Controles*/}
      <OrbitControls
        ref={controlsRef}
        enableDamping
        enabled={controlsEnabled}
        enableRotate={!cameraLock}
        zoomToCursor={!syncedCameraRef}
        onStart={handleCameraStart}
        dampingFactor={0.25}
        makeDefault

      />

      {/* Background para capturar cliques */}
      <mesh onClick={handleBackgroundClick} visible={false}>
        <planeGeometry args={[1000, 1000]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* One line every grid.size, so the spacing reads as the size chosen: section lines are left
          out, as they would paint over every other line. The grid fades out 70 cells away whatever
          their size, since smaller cells blur into a flat gray sooner, and it follows the camera so
          a short fade still covers wherever it goes */}
      {(!cameraLock && !syncedCameraRef && grid.visible) && (
        <Grid infiniteGrid followCamera cellColor="gray" cellSize={grid.size} sectionThickness={0} fadeDistance={grid.size * 70} fadeStrength={0.5} />
      )}

      {cameraLock && <RotationGesture target={rotationTarget} onRotate={markViewChanged} movedRef={hasRotated} />}

      {/* Lies in front of the row where it was laid out, so a model can be dragged onto it */}
      {ruler && <Ruler layout={ruler} y={floorY} />}

      {/* Turns along with the models when the camera is locked, as it is part of the comparison */}
      {reference && (
        <group position={[reference.x, cameraLock ? 0 : floorY, 0]}>
          {cameraLock ? (
            <RotationGroup target={rotationTarget}>
              <ReferenceObject kind={scale.reference.kind} centered />
            </RotationGroup>
          ) : (
            <ReferenceObject kind={scale.reference.kind} />
          )}
          <ReferenceLabel kind={scale.reference.kind} y={cameraLock ? reference.height / 2 : reference.height} unit={scale.unit} />
        </group>
      )}


      {/* Renderiza todos os modelos do arquivo de dados */}
      {currentObjects.map((modelInfo, index) => (
        <group key={modelInfo.link} position={[objectPositions[index] ?? 0, 0, 0]} >
          {/* Each model waits for its own file. Without this boundary a loading model suspends the
              Canvas, which holds back every update of the page until it arrives, the loading
              indicator included */}
          <Suspense fallback={null}>
          {cameraLock ? (
            <RotationGroup target={rotationTarget}>
              <Model
                modelLink={modelInfo.link}
                positionMode='center'
                onHover={handleHover}
                onClick={handleModelClick}
                dimensions={modelInfo.dimensions}
                measure={measure}
              />
            </RotationGroup>
          ) : syncedCameraRef ? (
            <Model
              modelLink={modelInfo.link}
              positionMode='base'
              onHover={handleHover}
              onClick={handleModelClick}
              dimensions={modelInfo.dimensions}
              measure={measure}
            />
          ) : 
          (
            <DraggableModel
              modelInfo={modelInfo}
              offsets={dragOffsets}
              resetToken={resetToken}
              measure={measure}
              onHover={handleHover}
              onClick={handleModelClick}
              onDragStart={() => {
                setIsDragging(true);
                markViewChanged();
              }}
              onDragEnd={() => setTimeout(() => setIsDragging(false), 0)}
            />
          )
          }
          </Suspense>
        </group>
      ))}
      
      {/* Efeitos de Pós-processamento */}
      <EffectComposer autoClear={false}>
        <Outline
          selection={outlinedObjects}
          visibleEdgeColor={0xffffff}
          hiddenEdgeColor={0xffffff}
          edgeStrength={2}
        />
      </EffectComposer>
    </>
  );
}