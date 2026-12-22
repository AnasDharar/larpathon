import { useMemo } from 'react';
import * as THREE from 'three';
import type { ItemModelId } from '../../game/itemCatalog';

let cachedItemMats: ReturnType<typeof createItemMaterials> | null = null;

function createItemMaterials() {
  return {
    espresso: new THREE.MeshStandardMaterial({ color: '#2F2118', roughness: 0.35, metalness: 0.1 }),
    brass: new THREE.MeshStandardMaterial({ color: '#C9A255', roughness: 0.28, metalness: 0.85 }),
    redPlastic: new THREE.MeshStandardMaterial({ color: '#B94736', roughness: 0.32, metalness: 0.08 }),
    darkLens: new THREE.MeshStandardMaterial({ color: '#1F2329', roughness: 0.12, metalness: 0.35 }),
    clearLens: new THREE.MeshStandardMaterial({
      color: '#D8F1FF',
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
    }),
    oldLens: new THREE.MeshStandardMaterial({
      color: '#E6E3C8',
      roughness: 0.38,
      metalness: 0.05,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
    }),
    scratch: new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.72 }),
    steel: new THREE.MeshStandardMaterial({ color: '#BFC6CC', roughness: 0.25, metalness: 0.88 }),
    tealPlastic: new THREE.MeshStandardMaterial({ color: '#3E8C8E', roughness: 0.42 }),
    matteCharcoal: new THREE.MeshStandardMaterial({ color: '#3A3B3F', roughness: 0.65 }),
    tortoise: new THREE.MeshStandardMaterial({ color: '#6E4528', roughness: 0.36 }),
    duckYellow: new THREE.MeshStandardMaterial({ color: '#DFA947', roughness: 0.62, flatShading: true }),
    duckBeak: new THREE.MeshStandardMaterial({ color: '#C96643', roughness: 0.6, flatShading: true }),
    bookCover: new THREE.MeshStandardMaterial({ color: '#4B7482', roughness: 0.8 }),
    bookPages: new THREE.MeshStandardMaterial({ color: '#F5EFE2', roughness: 0.94 }),
    mugCream: new THREE.MeshStandardMaterial({ color: '#F2ECE1', roughness: 0.38, flatShading: true }),
    coffeeRing: new THREE.MeshStandardMaterial({ color: '#5A3A24', roughness: 0.82 }),
    cubeBase: new THREE.MeshStandardMaterial({ color: '#262321', roughness: 0.55 }),
  };
}

function getItemMaterials() {
  if (!cachedItemMats) cachedItemMats = createItemMaterials();
  return cachedItemMats;
}

/**
 * Reusable stylized low-poly meshes for actual spectacles, old backup spectacles,
 * spectacle-shaped decoys, and tossable bedroom props.
 * Carefully proportioned so they read cleanly during close-up inspection.
 */
export function ItemMesh({ modelId }: { modelId: ItemModelId }) {
  const mats = useMemo(() => getItemMaterials(), []);

  switch (modelId) {
    case 'actual_spectacles':
      return (
        <group scale={1.15}>
          {/* Left & right rectangular espresso frames */}
          {[-0.044, 0.044].map((x, i) => (
            <group key={i} position={[x, 0, -0.025]}>
              {/* Frame rim */}
              <mesh position={[0, 0.017, 0]} material={mats.espresso} castShadow>
                <boxGeometry args={[0.056, 0.008, 0.009]} />
              </mesh>
              <mesh position={[0, -0.017, 0]} material={mats.espresso} castShadow>
                <boxGeometry args={[0.056, 0.007, 0.009]} />
              </mesh>
              <mesh position={[-0.026, 0, 0]} material={mats.espresso} castShadow>
                <boxGeometry args={[0.007, 0.04, 0.009]} />
              </mesh>
              <mesh position={[0.026, 0, 0]} material={mats.espresso} castShadow>
                <boxGeometry args={[0.007, 0.04, 0.009]} />
              </mesh>
              {/* Clear glass lens */}
              <mesh position={[0, 0, 0]} material={mats.clearLens}>
                <planeGeometry args={[0.046, 0.028]} />
              </mesh>
              {/* Brass corner rivet */}
              <mesh position={[x < 0 ? -0.024 : 0.024, 0.015, -0.005]} material={mats.brass}>
                <boxGeometry args={[0.006, 0.005, 0.004]} />
              </mesh>
              {/* Temple arm folded nicely back */}
              <mesh position={[x < 0 ? -0.027 : 0.027, 0.01, 0.052]} material={mats.espresso} castShadow>
                <boxGeometry args={[0.006, 0.007, 0.11]} />
              </mesh>
              {/* Brass earpiece hinge */}
              <mesh position={[x < 0 ? -0.027 : 0.027, 0.01, 0.002]} material={mats.brass}>
                <boxGeometry args={[0.008, 0.009, 0.012]} />
              </mesh>
            </group>
          ))}
          {/* Brass nose bridge */}
          <mesh position={[0, 0.007, -0.025]} material={mats.brass} castShadow>
            <boxGeometry args={[0.036, 0.006, 0.008]} />
          </mesh>
        </group>
      );

    case 'old_spectacles':
      return (
        <group scale={1.15}>
          {/* Vintage round brass wire frames */}
          {[-0.042, 0.042].map((x, i) => (
            <group key={i} position={[x, 0, -0.025]}>
              <mesh material={mats.brass} castShadow>
                <torusGeometry args={[0.024, 0.0038, 7, 16]} />
              </mesh>
              <mesh material={mats.oldLens}>
                <circleGeometry args={[0.022, 16]} />
              </mesh>
              {/* Visible diagonal scratch mark on the right lens! */}
              {i === 1 && (
                <mesh position={[0.002, 0.002, 0.002]} rotation={[0, 0, 0.72]} material={mats.scratch}>
                  <planeGeometry args={[0.032, 0.0028]} />
                </mesh>
              )}
              {/* Slightly crooked wire temple arm */}
              <mesh
                position={[x < 0 ? -0.025 : 0.025, 0.003, 0.048]}
                rotation={[i === 0 ? 0.04 : -0.08, 0, 0]}
                material={mats.brass}
                castShadow
              >
                <cylinderGeometry args={[0.0028, 0.0028, 0.105, 5]} />
              </mesh>
            </group>
          ))}
          {/* Arched bridge */}
          <mesh position={[0, 0.008, -0.025]} rotation={[0, 0, Math.PI / 2]} material={mats.brass}>
            <cylinderGeometry args={[0.0032, 0.0032, 0.038, 5]} />
          </mesh>
        </group>
      );

    case 'decoy_sunglasses':
      return (
        <group scale={1.16}>
          {[-0.046, 0.046].map((x, i) => (
            <group key={i} position={[x, 0, -0.026]}>
              <mesh material={mats.redPlastic} castShadow>
                <torusGeometry args={[0.026, 0.007, 6, 8]} />
              </mesh>
              <mesh material={mats.darkLens}>
                <circleGeometry args={[0.023, 8]} />
              </mesh>
              {/* Thick temple arm */}
              <mesh position={[x < 0 ? -0.03 : 0.03, 0.01, 0.05]} material={mats.redPlastic} castShadow>
                <boxGeometry args={[0.009, 0.012, 0.11]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.014, -0.026]} material={mats.redPlastic} castShadow>
            <boxGeometry args={[0.044, 0.012, 0.012]} />
          </mesh>
        </group>
      );

    case 'decoy_scissors':
      return (
        <group rotation={[Math.PI / 2, 0, 0]} scale={1.1}>
          {/* Twin bright teal finger loops (very glasses-like from afar!) */}
          {[-0.032, 0.032].map((x, i) => (
            <mesh key={i} position={[x, -0.055, 0]} material={mats.tealPlastic} castShadow>
              <torusGeometry args={[0.022, 0.0065, 6, 12]} />
            </mesh>
          ))}
          {/* Crossed steel blades */}
          <mesh position={[-0.004, 0.045, 0.002]} rotation={[0, 0, -0.14]} material={mats.steel} castShadow>
            <boxGeometry args={[0.016, 0.15, 0.004]} />
          </mesh>
          <mesh position={[0.004, 0.045, -0.002]} rotation={[0, 0, 0.14]} material={mats.steel} castShadow>
            <boxGeometry args={[0.016, 0.15, 0.004]} />
          </mesh>
          {/* Pivot screw */}
          <mesh position={[0, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
            <cylinderGeometry args={[0.007, 0.007, 0.012, 8]} />
          </mesh>
        </group>
      );

    case 'decoy_earbuds':
      return (
        <group scale={1.15}>
          {/* Headband lying flat */}
          <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.matteCharcoal} castShadow>
            <torusGeometry args={[0.068, 0.01, 6, 16, Math.PI]} />
          </mesh>
          {/* Twin round dark ear cups */}
          {[-0.064, 0.064].map((x, i) => (
            <group key={i} position={[x, 0, 0]}>
              <mesh rotation={[0, Math.PI / 2, 0]} material={mats.matteCharcoal} castShadow>
                <cylinderGeometry args={[0.032, 0.032, 0.022, 10]} />
              </mesh>
              <mesh position={[x < 0 ? 0.012 : -0.012, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.brass}>
                <cylinderGeometry args={[0.016, 0.016, 0.006, 8]} />
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'decoy_hairband':
      return (
        <group rotation={[Math.PI / 2, 0, 0]} scale={1.1}>
          <mesh material={mats.tortoise} castShadow>
            <torusGeometry args={[0.072, 0.011, 6, 18, Math.PI * 1.15]} />
          </mesh>
          {/* Decorative brass accent band */}
          <mesh position={[0, 0.072, 0]} material={mats.brass}>
            <boxGeometry args={[0.026, 0.018, 0.026]} />
          </mesh>
        </group>
      );

    case 'prop_duck':
      return (
        <group>
          <mesh position={[0, -0.02, 0]} scale={[1.15, 0.8, 0.85]} material={mats.duckYellow} castShadow>
            <dodecahedronGeometry args={[0.075, 0]} />
          </mesh>
          <mesh position={[0.055, 0.048, 0]} material={mats.duckYellow} castShadow>
            <dodecahedronGeometry args={[0.045, 0]} />
          </mesh>
          <mesh position={[0.1, 0.045, 0]} rotation={[0, 0, -Math.PI / 2]} material={mats.duckBeak}>
            <coneGeometry args={[0.019, 0.044, 5]} />
          </mesh>
          {/* Tiny eyes */}
          {[-0.022, 0.022].map((z, i) => (
            <mesh key={i} position={[0.088, 0.064, z]} material={mats.espresso}>
              <sphereGeometry args={[0.007, 6, 6]} />
            </mesh>
          ))}
        </group>
      );

    case 'prop_rubiks_cube': {
      const colors = ['#D14D3E', '#4888B5', '#E8B844', '#5A9C5F', '#E67C35', '#F4EFE4'];
      return (
        <group>
          <mesh material={mats.cubeBase} castShadow>
            <boxGeometry args={[0.09, 0.09, 0.09]} />
          </mesh>
          {/* Stickers on top face */}
          {[-0.026, 0, 0.026].map((x, ix) =>
            [-0.026, 0, 0.026].map((z, iz) => (
              <mesh
                key={`t-${ix}-${iz}`}
                position={[x, 0.046, z]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <planeGeometry args={[0.022, 0.022]} />
                <meshStandardMaterial color={colors[(ix * 2 + iz) % colors.length]} roughness={0.4} />
              </mesh>
            )),
          )}
          {/* Stickers on front face */}
          {[-0.026, 0, 0.026].map((x, ix) =>
            [-0.026, 0, 0.026].map((y, iy) => (
              <mesh key={`f-${ix}-${iy}`} position={[x, y, 0.046]}>
                <planeGeometry args={[0.022, 0.022]} />
                <meshStandardMaterial color={colors[(ix + iy * 3 + 1) % colors.length]} roughness={0.4} />
              </mesh>
            )),
          )}
          {/* Stickers on right face */}
          {[-0.026, 0, 0.026].map((z, iz) =>
            [-0.026, 0, 0.026].map((y, iy) => (
              <mesh
                key={`r-${iz}-${iy}`}
                position={[0.046, y, z]}
                rotation={[0, Math.PI / 2, 0]}
              >
                <planeGeometry args={[0.022, 0.022]} />
                <meshStandardMaterial color={colors[(iz * 2 + iy + 3) % colors.length]} roughness={0.4} />
              </mesh>
            )),
          )}
        </group>
      );
    }

    case 'prop_paperback':
      return (
        <group>
          <mesh material={mats.bookPages} castShadow>
            <boxGeometry args={[0.155, 0.036, 0.215]} />
          </mesh>
          <mesh position={[0, 0.02, 0]} material={mats.bookCover} castShadow>
            <boxGeometry args={[0.165, 0.008, 0.225]} />
          </mesh>
          <mesh position={[0, -0.02, 0]} material={mats.bookCover}>
            <boxGeometry args={[0.165, 0.008, 0.225]} />
          </mesh>
          <mesh position={[-0.08, 0, 0]} material={mats.bookCover}>
            <boxGeometry args={[0.01, 0.048, 0.225]} />
          </mesh>
          {/* Decorative cover stripe */}
          <mesh position={[0.006, 0.025, 0.02]} material={mats.duckYellow}>
            <boxGeometry args={[0.11, 0.002, 0.036]} />
          </mesh>
        </group>
      );

    case 'prop_mug':
      return (
        <group>
          <mesh material={mats.mugCream} castShadow>
            <cylinderGeometry args={[0.048, 0.042, 0.11, 10]} />
          </mesh>
          <mesh position={[0.052, 0.002, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.mugCream} castShadow>
            <torusGeometry args={[0.026, 0.009, 6, 10]} />
          </mesh>
          {/* Dried coffee ring inside */}
          <mesh position={[0, 0.053, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.coffeeRing}>
            <circleGeometry args={[0.04, 10]} />
          </mesh>
        </group>
      );
  }
}
