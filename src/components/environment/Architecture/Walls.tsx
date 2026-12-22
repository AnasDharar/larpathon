import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { ROOM_CONFIG } from '../../game/GameConfig';
import { getSharedMaterials } from '../materials';

interface WallPanelProps {
  centerX: number;
  centerZ: number;
  length: number;
  axis: 'x' | 'z';
  bottomY?: number;
  topY?: number;
  wainscot?: boolean;
  crown?: boolean;
  inwardSign: 1 | -1; // normal direction facing inside room
}

const WAINSCOT_HEIGHT = 1.0;

/**
 * Reusable wall segment with cream upper plaster, sage-olive lower wainscot,
 * wooden baseboard, chair rail, and crown molding on the interior face.
 */
function WallPanel({
  centerX,
  centerZ,
  length,
  axis,
  bottomY = 0,
  topY = ROOM_CONFIG.height,
  wainscot = true,
  crown = true,
  inwardSign,
}: WallPanelProps) {
  const mats = useMemo(() => getSharedMaterials(), []);
  const t = ROOM_CONFIG.wallThickness;
  const h = topY - bottomY;
  const midY = bottomY + h * 0.5;

  const isX = axis === 'x';
  const coreArgs: [number, number, number] = isX ? [length, h, t] : [t, h, length];
  const trimOffset = t * 0.5 + 0.012;

  const trimPos = (y: number): [number, number, number] =>
    isX
      ? [centerX, y, centerZ + inwardSign * trimOffset]
      : [centerX + inwardSign * trimOffset, y, centerZ];

  const wainscotTop = Math.min(topY, WAINSCOT_HEIGHT);
  const wainscotH = wainscotTop - bottomY;
  const showWainscot = wainscot && wainscotH > 0.02;

  const trimSize = (height: number, depth = 0.026): [number, number, number] =>
    isX ? [length, height, depth] : [depth, height, length];

  const upperBottom = showWainscot ? wainscotTop : bottomY;
  const upperH = topY - upperBottom;

  return (
    <group>
      {/* Structural outer/backing wall block (casts shadows to block outside light around window) */}
      <mesh
        position={[centerX, midY, centerZ]}
        material={mats.wallUpper}
        castShadow
        receiveShadow
      >
        <boxGeometry args={coreArgs} />
      </mesh>

      {/* Interior lower wainscot */}
      {showWainscot && (
        <mesh
          position={
            isX
              ? [centerX, bottomY + wainscotH * 0.5, centerZ + inwardSign * (t * 0.5 + 0.004)]
              : [centerX + inwardSign * (t * 0.5 + 0.004), bottomY + wainscotH * 0.5, centerZ]
          }
          material={mats.wallLower}
          receiveShadow
        >
          <boxGeometry args={isX ? [length, wainscotH, 0.01] : [0.01, wainscotH, length]} />
        </mesh>
      )}

      {/* Wooden baseboard along floor */}
      {bottomY === 0 && (
        <mesh position={trimPos(0.065)} material={mats.woodTrim} receiveShadow>
          <boxGeometry args={trimSize(0.13, 0.032)} />
        </mesh>
      )}

      {/* Chair rail molding separating sage lower & cream upper wall */}
      {showWainscot && Math.abs(wainscotTop - WAINSCOT_HEIGHT) < 0.05 && upperH > 0.05 && (
        <mesh position={trimPos(WAINSCOT_HEIGHT)} material={mats.trimCream} receiveShadow>
          <boxGeometry args={trimSize(0.055, 0.036)} />
        </mesh>
      )}

      {/* Crown molding near ceiling */}
      {crown && topY >= ROOM_CONFIG.height - 0.02 && (
        <mesh position={trimPos(ROOM_CONFIG.height - 0.045)} material={mats.trimCream} receiveShadow>
          <boxGeometry args={trimSize(0.09, 0.04)} />
        </mesh>
      )}
    </group>
  );
}

/**
 * Four surrounding bedroom walls with real structural openings for the North window
 * and South entrance door so natural daylight streams straight into the room.
 */
export function Walls() {
  const { depth, height, halfWidth, halfDepth, wallThickness, window: win, door } =
    ROOM_CONFIG;
  const halfT = wallThickness * 0.5;

  // North wall segments around window opening
  const winLeft = win.centerX - win.width * 0.5;
  const winRight = win.centerX + win.width * 0.5;
  const northLeftLen = winLeft - -halfWidth;
  const northRightLen = halfWidth - winRight;

  // South wall segments around door opening
  const doorLeft = door.centerX - door.width * 0.5;
  const doorRight = door.centerX + door.width * 0.5;
  const southLeftLen = doorLeft - -halfWidth;
  const southRightLen = halfWidth - doorRight;

  return (
    <group name="walls">
      {/* WEST WALL (X = -halfWidth) */}
      <WallPanel
        centerX={-halfWidth - halfT}
        centerZ={0}
        length={depth + wallThickness * 2}
        axis="z"
        inwardSign={1}
      />

      {/* EAST WALL (X = +halfWidth) */}
      <WallPanel
        centerX={halfWidth + halfT}
        centerZ={0}
        length={depth + wallThickness * 2}
        axis="z"
        inwardSign={-1}
      />

      {/* NORTH WALL (Z = -halfDepth) with real window opening */}
      <WallPanel
        centerX={-halfWidth + northLeftLen * 0.5}
        centerZ={-halfDepth - halfT}
        length={northLeftLen}
        axis="x"
        inwardSign={1}
      />
      <WallPanel
        centerX={winRight + northRightLen * 0.5}
        centerZ={-halfDepth - halfT}
        length={northRightLen}
        axis="x"
        inwardSign={1}
      />
      {/* Under window */}
      <WallPanel
        centerX={win.centerX}
        centerZ={-halfDepth - halfT}
        length={win.width}
        axis="x"
        bottomY={0}
        topY={win.bottomY}
        crown={false}
        inwardSign={1}
      />
      {/* Above window */}
      <WallPanel
        centerX={win.centerX}
        centerZ={-halfDepth - halfT}
        length={win.width}
        axis="x"
        bottomY={win.topY}
        topY={height}
        wainscot={false}
        inwardSign={1}
      />

      {/* SOUTH WALL (Z = +halfDepth) with door opening */}
      <WallPanel
        centerX={-halfWidth + southLeftLen * 0.5}
        centerZ={halfDepth + halfT}
        length={southLeftLen}
        axis="x"
        inwardSign={-1}
      />
      <WallPanel
        centerX={doorRight + southRightLen * 0.5}
        centerZ={halfDepth + halfT}
        length={southRightLen}
        axis="x"
        inwardSign={-1}
      />
      {/* Above door */}
      <WallPanel
        centerX={door.centerX}
        centerZ={halfDepth + halfT}
        length={door.width}
        axis="x"
        bottomY={door.height}
        topY={height}
        wainscot={false}
        inwardSign={-1}
      />

      {/* Clean, solid physics colliders for all four walls */}
      <RigidBody type="fixed" colliders={false} name="walls_collider">
        {/* West wall */}
        <CuboidCollider
          args={[halfT, height * 0.5, halfDepth + wallThickness]}
          position={[-halfWidth - halfT, height * 0.5, 0]}
        />
        {/* East wall */}
        <CuboidCollider
          args={[halfT, height * 0.5, halfDepth + wallThickness]}
          position={[halfWidth + halfT, height * 0.5, 0]}
        />
        {/* North wall (solid across so player cannot climb through window) */}
        <CuboidCollider
          args={[halfWidth + wallThickness, height * 0.5, halfT]}
          position={[0, height * 0.5, -halfDepth - halfT]}
        />
        {/* South wall split cleanly around the bedroom entrance doorway so players can enter the hallway */}
        <CuboidCollider
          args={[southLeftLen * 0.5, height * 0.5, halfT]}
          position={[-halfWidth + southLeftLen * 0.5, height * 0.5, halfDepth + halfT]}
        />
        <CuboidCollider
          args={[southRightLen * 0.5, height * 0.5, halfT]}
          position={[doorRight + southRightLen * 0.5, height * 0.5, halfDepth + halfT]}
        />
        <CuboidCollider
          args={[door.width * 0.5, (height - door.height) * 0.5, halfT]}
          position={[door.centerX, door.height + (height - door.height) * 0.5, halfDepth + halfT]}
        />
      </RigidBody>
    </group>
  );
}
