import * as THREE from 'three';

function finish(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createCafeSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 280;
  const ctx = canvas.getContext('2d')!;

  // Warm painted cream signboard with espresso double border
  ctx.fillStyle = '#FAF2E4';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#6E3642';
  ctx.lineWidth = 14;
  ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

  ctx.strokeStyle = '#C99B58';
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);

  // Cute steaming coffee cup emblem left & right
  const drawCup = (cx: number, cy: number) => {
    ctx.fillStyle = '#6E3642';
    ctx.beginPath();
    ctx.roundRect(cx - 28, cy - 10, 56, 44, [4, 4, 20, 20]);
    ctx.fill();
    ctx.strokeStyle = '#6E3642';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx + 30, cy + 10, 12, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.fillRect(cx - 38, cy + 36, 76, 8);
    // Steam curls
    ctx.strokeStyle = '#C99B58';
    ctx.lineWidth = 4;
    [-12, 0, 12].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy - 18);
      ctx.quadraticCurveTo(cx + ox - 8, cy - 30, cx + ox + 4, cy - 44);
      ctx.stroke();
    });
  };
  drawCup(132, 134);
  drawCup(canvas.width - 132, 134);

  ctx.fillStyle = '#4B232D';
  ctx.textAlign = 'center';
  ctx.font = '700 84px Georgia, serif';
  ctx.fillText('BREW & BLOOM', canvas.width / 2, 136);

  ctx.fillStyle = '#9D6249';
  ctx.font = '600 28px system-ui, sans-serif';
  ctx.fillText('CAFÉ   ·   BAKERY   ·   MATCHA BAR', canvas.width / 2, 198);

  return finish(canvas);
}

export function createChalkboardTexture(bumpy: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2B3130';
  ctx.fillRect(0, 0, 512, 680);

  // Subtle chalk smudge
  ctx.fillStyle = 'rgba(255,250,240,0.035)';
  ctx.beginPath();
  ctx.ellipse(240, 320, 190, 240, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(250,242,226,0.55)';
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 24, 464, 632);

  ctx.fillStyle = '#F7D28B';
  ctx.textAlign = 'center';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText("TODAY'S SPECIALS", 256, 108);

  ctx.strokeStyle = 'rgba(247,210,139,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(88, 132);
  ctx.lineTo(424, 132);
  ctx.stroke();

  ctx.fillStyle = '#FAF3E7';
  ctx.font = '600 34px Georgia, serif';
  ctx.fillText('Iced Honey Matcha', 256, 224);
  ctx.font = '500 24px system-ui, sans-serif';
  ctx.fillStyle = '#CBD6CF';
  ctx.fillText('sweet · chilled · comforting', 256, 260);

  ctx.fillStyle = '#FAF3E7';
  ctx.font = '600 34px Georgia, serif';
  ctx.fillText('Truffle Cream Pasta', 256, 368);
  ctx.font = '500 24px system-ui, sans-serif';
  ctx.fillStyle = '#CBD6CF';
  ctx.fillText('warm classic Italian', 256, 404);

  ctx.fillStyle = bumpy ? '#F5A172' : '#E8C1A8';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText(bumpy ? '★ Please park cones outside' : '★ First dates welcome!', 256, 540);
  ctx.fillText(bumpy ? '   (not on scooters!)' : '   Ask for window seats', 256, 578);

  return finish(canvas);
}

export function createCafeMenuBoardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 420;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#252B2B';
  ctx.fillRect(0, 0, 768, 420);
  ctx.strokeStyle = '#C99B58';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 732, 384);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F4C97A';
  ctx.font = '700 42px Georgia, serif';
  ctx.fillText('MENU · BREW & BLOOM', 384, 88);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FBF4E7';
  ctx.font = '600 28px Georgia, serif';
  const items = [
    ['Iced Honey Matcha', '$5.50'],
    ['Oat Flat White', '$4.75'],
    ['Truffle Cream Pasta', '$14.00'],
    ['Butter Croissant', '$4.00'],
    ['Mystery Biscuit', '???'],
  ];
  items.forEach(([name, price], i) => {
    const y = 160 + i * 48;
    ctx.fillStyle = i === 4 ? '#9AA5A0' : '#FBF4E7';
    ctx.fillText(name, 78, y);
    ctx.textAlign = 'right';
    ctx.fillText(price, 690, y);
    ctx.textAlign = 'left';
  });

  return finish(canvas);
}

export function createAlarmClockTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#181412';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#3B2F27';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.fillStyle = '#FF6947';
  ctx.font = '700 72px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('08:58', 128, 86);
  ctx.fillStyle = '#FFB299';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('LATE FOR DATE?!', 128, 114);
  return finish(canvas);
}

export function createRoadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#4B5058';
  ctx.fillRect(0, 0, 512, 512);

  // Fine asphalt speckle
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 64 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Center dashed warm yellow lane markings
  ctx.fillStyle = '#ECC163';
  for (let x = 20; x < 512; x += 128) {
    ctx.fillRect(x, 248, 68, 16);
  }
  // Outer faint edge lines
  ctx.fillStyle = 'rgba(245,238,224,0.45)';
  ctx.fillRect(0, 26, 512, 10);
  ctx.fillRect(0, 476, 512, 10);
  return finish(canvas, 6, 1);
}

export function createCheckerFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const size = 128;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#EFE3CE' : '#C98A69';
      ctx.fillRect(x * size, y * size, size, size);
      ctx.strokeStyle = 'rgba(92,58,42,0.12)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x * size, y * size, size, size);
    }
  }
  return finish(canvas, 4, 4);
}

export function createBotanicalArtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F7EFE1';
  ctx.fillRect(0, 0, 256, 320);

  // Soft terracotta sun arch
  ctx.fillStyle = '#E09D78';
  ctx.beginPath();
  ctx.arc(128, 148, 64, 0, Math.PI * 2);
  ctx.fill();

  // Stylized botanical stem & leaves
  ctx.strokeStyle = '#3F6349';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 286);
  ctx.quadraticCurveTo(114, 180, 142, 74);
  ctx.stroke();

  const leaves: [number, number, number][] = [
    [106, 224, -0.7],
    [152, 200, 0.7],
    [102, 162, -0.6],
    [158, 138, 0.65],
    [120, 108, -0.4],
  ];
  ctx.fillStyle = '#4E7B57';
  leaves.forEach(([lx, ly, rot]) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  return finish(canvas);
}

export function createStorySkyTexture(
  mood: 'morning' | 'golden' | 'sunset' | 'rainy',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (mood === 'morning') {
    grad.addColorStop(0.0, '#6AAAD8');
    grad.addColorStop(0.5, '#A9D5EF');
    grad.addColorStop(0.84, '#F7E1BD');
    grad.addColorStop(1.0, '#FBEFD9');
  } else if (mood === 'golden') {
    grad.addColorStop(0.0, '#5F84AE');
    grad.addColorStop(0.45, '#E4AD7A');
    grad.addColorStop(0.82, '#FAD69E');
    grad.addColorStop(1.0, '#FFF1D2');
  } else if (mood === 'sunset') {
    grad.addColorStop(0.0, '#4E5B88');
    grad.addColorStop(0.42, '#C87878');
    grad.addColorStop(0.78, '#F2AE79');
    grad.addColorStop(1.0, '#FFE3AC');
  } else {
    grad.addColorStop(0.0, '#222B38');
    grad.addColorStop(0.55, '#374657');
    grad.addColorStop(1.0, '#526273');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  return finish(canvas);
}
