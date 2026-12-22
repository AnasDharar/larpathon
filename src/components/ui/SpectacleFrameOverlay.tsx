import { useGameStore } from '../../store/gameStore';
import { useVisionStore } from '../../store/visionStore';
import { useCutsceneStore } from '../../store/cutsceneStore';

/**
 * Renders the subtle, softly blurred peripheral border of the spectacles you are wearing,
 * recreating how your own frames sit along the outer edges of your real-life vision.
 */
export function SpectacleFrameOverlay() {
  const gamePhase = useGameStore((s) => s.gamePhase);
  const equippedId = useVisionStore((s) => s.equippedId);
  const activeCutscene = useCutsceneStore((s) => s.activeCutscene);

  if (gamePhase === 'start' || equippedId === 'none' || activeCutscene) return null;

  const isOld = equippedId === 'old_spectacles';

  return (
    <div
      className={`glasses-frame-overlay ${isOld ? 'glasses-frame-overlay--old' : 'glasses-frame-overlay--actual'}`}
      aria-hidden="true"
    >
      {isOld ? (
        /* Vintage round brass wire rims along outer edges */
        <svg viewBox="0 0 1000 600" preserveAspectRatio="none" className="glasses-frame-svg">
          {/* Outer subtle frame shadow */}
          <ellipse
            cx="245"
            cy="300"
            rx="275"
            ry="292"
            fill="none"
            stroke="#594322"
            strokeWidth="22"
          />
          <ellipse
            cx="755"
            cy="300"
            rx="275"
            ry="292"
            fill="none"
            stroke="#594322"
            strokeWidth="22"
          />
          {/* Inner warm brass glint */}
          <ellipse
            cx="245"
            cy="300"
            rx="268"
            ry="284"
            fill="none"
            stroke="#C9A255"
            strokeWidth="9"
            opacity="0.72"
          />
          <ellipse
            cx="755"
            cy="300"
            rx="268"
            ry="284"
            fill="none"
            stroke="#C9A255"
            strokeWidth="9"
            opacity="0.72"
          />
          {/* Subtle top nose-bridge shadow */}
          <path
            d="M 468 250 Q 500 220 532 250"
            fill="none"
            stroke="#594322"
            strokeWidth="16"
            strokeLinecap="round"
            opacity="0.45"
          />
        </svg>
      ) : (
        /* Modern dark espresso rectangular frames framing the corners */
        <svg viewBox="0 0 1000 600" preserveAspectRatio="none" className="glasses-frame-svg">
          <rect
            x="-28"
            y="-18"
            width="516"
            height="636"
            rx="88"
            ry="88"
            fill="none"
            stroke="#241811"
            strokeWidth="34"
          />
          <rect
            x="512"
            y="-18"
            width="516"
            height="636"
            rx="88"
            ry="88"
            fill="none"
            stroke="#241811"
            strokeWidth="34"
          />
          {/* Faint top nose bridge between lenses */}
          <path
            d="M 476 210 Q 500 185 524 210"
            fill="none"
            stroke="#2B1D14"
            strokeWidth="22"
            strokeLinecap="round"
            opacity="0.52"
          />
          {/* Ultra-subtle inner edge sheen */}
          <rect
            x="-12"
            y="-2"
            width="484"
            height="604"
            rx="78"
            ry="78"
            fill="none"
            stroke="rgba(210, 232, 245, 0.25)"
            strokeWidth="4"
          />
          <rect
            x="528"
            y="-2"
            width="484"
            height="604"
            rx="78"
            ry="78"
            fill="none"
            stroke="rgba(210, 232, 245, 0.25)"
            strokeWidth="4"
          />
        </svg>
      )}
    </div>
  );
}
