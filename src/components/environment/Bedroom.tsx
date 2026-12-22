import { Floor } from './Architecture/Floor';
import { Walls } from './Architecture/Walls';
import { Ceiling } from './Architecture/Ceiling';
import { Door } from './Architecture/Door';
import { Window } from './Architecture/Window';
import { Bed } from './Furniture/Bed';
import { BedsideTable } from './Furniture/BedsideTable';
import { Wardrobe } from './Furniture/Wardrobe';
import { Desk } from './Furniture/Desk';
import { Chair } from './Furniture/Chair';
import { Bookshelf } from './Furniture/Bookshelf';
import {
  AreaRug,
  FloorLamp,
  PottedPlant,
  StorageBench,
  SunbeamDustMotes,
  WallArtAndShelves,
  WallClock,
} from './Furniture/RoomDecor';
import { ROOM_CONFIG } from '../game/GameConfig';

/**
 * Complete stylized low-poly bedroom environment.
 * Modular architecture + furniture assembly designed so future rooms
 * can follow the exact same pattern without modifying the player controller.
 */
export function Bedroom({
  cutsceneDoorOpen = false,
  cutsceneDoorAngle,
}: {
  cutsceneDoorOpen?: boolean;
  cutsceneDoorAngle?: number;
} = {}) {
  return (
    <group name="bedroom">
      {/* Architecture */}
      <Floor />
      <Walls />
      <Ceiling />
      <Door forceOpen={cutsceneDoorOpen} openAngle={cutsceneDoorAngle} />
      <Window />

      {/* Floor textiles */}
      <AreaRug />

      {/* West wall zone: Bed + twin bedside tables + Study Desk & Chair */}
      <Bed position={[-2.86, 0, -1.65]} />
      <BedsideTable position={[-3.68, 0, -2.96]} variant="lamp" />
      <BedsideTable position={[-3.68, 0, -0.34]} variant="clock" />

      <Desk position={[-3.58, 0, 1.56]} rotation={[0, Math.PI / 2, 0]} />
      <Chair position={[-2.42, 0, 1.5]} rotation={[0, -Math.PI / 2 + 0.28, 0]} />
      <FloorLamp position={[-3.48, 0, 2.95]} />

      {/* East wall zone: Wardrobe + Bookshelf */}
      <Wardrobe position={[3.62, 0, -1.72]} rotation={[0, -Math.PI / 2, 0]} />
      <Bookshelf position={[3.76, 0, 1.48]} rotation={[0, -Math.PI / 2, 0]} />

      {/* South wall & corner accents */}
      <StorageBench position={[-0.78, 0, 3.12]} rotation={[0, Math.PI, 0]} />
      <PottedPlant position={[3.4, 0, 2.92]} scale={1.08} />
      <PottedPlant position={[2.68, 0, -3.02]} scale={0.86} />

      {/* Wall details */}
      <WallClock position={[2.46, 2.26, -ROOM_CONFIG.halfDepth + 0.015]} />
      <WallArtAndShelves />

      {/* Atmospheric sunlit dust motes */}
      <SunbeamDustMotes />
    </group>
  );
}
