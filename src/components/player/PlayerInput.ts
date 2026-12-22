export interface MovementInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
}

/**
 * Lightweight, event-driven keyboard input handler.
 * Avoids React state updates on key events and guarantees clean listener teardown.
 */
export class PlayerInput {
  readonly state: MovementInputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
  };

  private attached = false;

  private readonly handleKeyDown = (e: KeyboardEvent) => {
    // Allow browser shortcuts (Ctrl+R, Ctrl+Shift+I, etc.)
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    switch (e.code) {
      case 'KeyW':
        this.state.forward = true;
        break;
      case 'KeyS':
        this.state.backward = true;
        break;
      case 'KeyA':
        this.state.left = true;
        break;
      case 'KeyD':
        this.state.right = true;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.state.sprint = true;
        break;
      default:
        break;
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent) => {
    switch (e.code) {
      case 'KeyW':
        this.state.forward = false;
        break;
      case 'KeyS':
        this.state.backward = false;
        break;
      case 'KeyA':
        this.state.left = false;
        break;
      case 'KeyD':
        this.state.right = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.state.sprint = false;
        break;
      default:
        break;
    }
  };

  private readonly handleBlur = () => {
    this.reset();
  };

  private readonly handleVisibilityChange = () => {
    if (document.hidden) {
      this.reset();
    }
  };

  attach(): void {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  detach(): void {
    if (!this.attached) return;
    this.attached = false;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.reset();
  }

  reset(): void {
    this.state.forward = false;
    this.state.backward = false;
    this.state.left = false;
    this.state.right = false;
    this.state.sprint = false;
  }

  /**
   * Returns a normalized horizontal movement vector:
   * x = strafe (-1 left, +1 right), z = forward/back (+1 forward, -1 back).
   */
  getNormalizedAxes(): { moveX: number; moveZ: number; sprint: boolean } {
    let moveX = 0;
    let moveZ = 0;
    if (this.state.forward) moveZ += 1;
    if (this.state.backward) moveZ -= 1;
    if (this.state.right) moveX += 1;
    if (this.state.left) moveX -= 1;

    const length = Math.hypot(moveX, moveZ);
    if (length > 1) {
      moveX /= length;
      moveZ /= length;
    }

    return { moveX, moveZ, sprint: this.state.sprint };
  }
}
