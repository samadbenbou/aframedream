import { useMemo } from 'react';
import * as THREE from 'three';

/** Procedural wood grain (vertical streaks along the texture V axis). */
function woodTexture(base: string, dark: string, light: string, seed = 1): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, c.width, c.height);
  let s = seed * 9301;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 140; i++) {
    const x = rnd() * c.width;
    const w = 0.5 + rnd() * 2.2;
    g.strokeStyle = rnd() > 0.5 ? dark : light;
    g.globalAlpha = 0.08 + rnd() * 0.18;
    g.lineWidth = w;
    g.beginPath();
    const amp = 1 + rnd() * 4;
    const freq = 0.004 + rnd() * 0.01;
    for (let y = 0; y <= c.height; y += 8) {
      const xx = x + Math.sin(y * freq + i) * amp;
      if (y === 0) g.moveTo(xx, y);
      else g.lineTo(xx, y);
    }
    g.stroke();
  }
  // occasional knots
  for (let k = 0; k < 4; k++) {
    g.globalAlpha = 0.15;
    g.fillStyle = dark;
    g.beginPath();
    g.ellipse(rnd() * c.width, rnd() * c.height, 3 + rnd() * 4, 7 + rnd() * 8, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Standing-seam metal roof: thin seams along the slope. */
function seamTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3a3733';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#5a5650';
  g.fillRect(0, 0, 3, 64);
  g.fillStyle = '#2c2a27';
  g.fillRect(3, 0, 2, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Vertical board cladding (charred timber) for the rear gable. */
function boardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3d3934';
  g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    g.fillStyle = x % 64 === 0 ? '#45403a' : '#38342f';
    g.fillRect(x, 0, 30, 256);
    g.fillStyle = '#24221f';
    g.fillRect(x + 30, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface Materials {
  timber: THREE.MeshStandardMaterial;
  timberDeck: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  sip: THREE.MeshStandardMaterial;
  roof: THREE.MeshStandardMaterial;
  cladding: THREE.MeshStandardMaterial;
  frameDark: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  ground: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial[];
  trunk: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  glow: THREE.MeshStandardMaterial;
  stake: THREE.MeshStandardMaterial;
  string: THREE.MeshBasicMaterial;
  hill: THREE.MeshStandardMaterial[];
}

export function useMaterials(): Materials {
  return useMemo(() => {
    const timberTex = woodTexture('#b8996f', '#8a6c48', '#d2b48b', 3);
    timberTex.repeat.set(1, 3);
    const deckTex = woodTexture('#a98a63', '#7b5f40', '#c7a77c', 7);
    deckTex.repeat.set(6, 1.5);
    deckTex.rotation = Math.PI / 2;
    const seams = seamTexture();
    seams.repeat.set(18, 1);
    const boards = boardTexture();
    boards.repeat.set(0.85, 0.5);

    return {
      timber: new THREE.MeshStandardMaterial({ map: timberTex, color: '#ffffff', roughness: 0.78, metalness: 0 }),
      timberDeck: new THREE.MeshStandardMaterial({ map: deckTex, color: '#f2eadf', roughness: 0.85 }),
      concrete: new THREE.MeshStandardMaterial({ color: '#cbc4b8', roughness: 0.95 }),
      sip: new THREE.MeshStandardMaterial({ color: '#d9c4a0', roughness: 0.9 }),
      roof: new THREE.MeshStandardMaterial({ map: seams, color: '#ffffff', roughness: 0.55, metalness: 0.35 }),
      cladding: new THREE.MeshStandardMaterial({ map: boards, color: '#ffffff', roughness: 0.9 }),
      frameDark: new THREE.MeshStandardMaterial({ color: '#2f2d2a', roughness: 0.5, metalness: 0.4 }),
      glass: new THREE.MeshStandardMaterial({ color: '#a9b8b3', roughness: 0.06, metalness: 0.55, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
      ground: new THREE.MeshStandardMaterial({ color: '#d9cfbe', roughness: 1 }),
      stone: new THREE.MeshStandardMaterial({ color: '#c6b9a3', roughness: 0.96 }),
      foliage: [
        new THREE.MeshStandardMaterial({ color: '#9c9a7c', roughness: 0.92, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: '#b0ae8f', roughness: 0.92, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: '#868468', roughness: 0.92, flatShading: true }),
      ],
      trunk: new THREE.MeshStandardMaterial({ color: '#6f675c', roughness: 0.95 }),
      water: new THREE.MeshStandardMaterial({ color: '#9fb2ad', roughness: 0.08, metalness: 0.25 }),
      glow: new THREE.MeshStandardMaterial({ color: '#2b2824', emissive: new THREE.Color('#ffd7a3'), emissiveIntensity: 0, roughness: 1 }),
      stake: new THREE.MeshStandardMaterial({ color: '#8a6c48', roughness: 0.9 }),
      string: new THREE.MeshBasicMaterial({ color: '#716b63', transparent: true, opacity: 0.85 }),
      hill: [
        new THREE.MeshStandardMaterial({ color: '#d3c7b2', roughness: 1 }),
        new THREE.MeshStandardMaterial({ color: '#c8c3a8', roughness: 1 }),
      ],
    };
  }, []);
}
