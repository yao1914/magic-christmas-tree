
import { useState, useCallback } from 'react';
import { DecorationPhoto } from './types';

export const useTreeStore = () => {
  const [photos, setPhotos] = useState<DecorationPhoto[]>([]);
  const [rotationY, setRotationY] = useState(0);
  const [cameraY, setCameraY] = useState(2);
  const [cameraZ, setCameraZ] = useState(12); // Default zoom distance
  const [photoRotation, setPhotoRotation] = useState(0);
  const [letterContent, setLetterContent] = useState("");
  const [photoScale, setPhotoScale] = useState(1.0);

  const addPhoto = (url: string) => {
    const MAX_ATTEMPTS = 50;
    const MIN_DISTANCE = 0.6; // ~0.6 units is approx width of a photo, preventing >10% overlap

    let bestPos = null;
    let minObservedOverlap = Infinity;

    // Try to find a non-overlapping position
    for (let i = 0; i < MAX_ATTEMPTS; i++) {
      const level = Math.random() * 5; // Height (0 to 5)
      const radius = 4.0 - (level * 0.7);
      const angle = Math.random() * Math.PI * 2;

      const x = Math.cos(angle) * radius;
      const y = level - 1.5;
      const z = Math.sin(angle) * radius;

      // Check against all existing photos
      let valid = true;
      let closestDist = Infinity;

      for (const p of photos) {
        const dx = p.position[0] - x;
        const dy = p.position[1] - y;
        const dz = p.position[2] - z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (dist < closestDist) closestDist = dist;

        if (dist < MIN_DISTANCE) {
          valid = false;
          // Don't break immediately, we might want to track "least bad" if we fail all valid checks? 
          // Actually for simplicity, just break and retry.
          break;
        }
      }

      if (valid) {
        bestPos = { x, y, z, angle };
        break;
      }
    }

    // Fallback: If no valid spot found, just use the last generated random values (or purely random)
    // Realistically with 50 attempts it should find a spot unless tree is full.
    if (!bestPos) {
      // Just generate one final random one
      const level = Math.random() * 5;
      const radius = 4.0 - (level * 0.7);
      const angle = Math.random() * Math.PI * 2;
      bestPos = {
        x: Math.cos(angle) * radius,
        y: level - 1.5,
        z: Math.sin(angle) * radius,
        angle
      };
    }

    const newPhoto: DecorationPhoto = {
      id: Math.random().toString(36).substr(2, 9),
      url,
      position: [bestPos.x, bestPos.y, bestPos.z],
      rotation: [0, -bestPos.angle, 0]
    };
    setPhotos(prev => [...prev, newPhoto]);
  };

  const removePhoto = (id: string) => {
    setPhotos(prev => prev.filter(p => p.id !== id));
  };

  return {
    photos,
    addPhoto,
    removePhoto,
    rotationY,
    setRotationY,
    cameraY,
    setCameraY,
    cameraZ,
    setCameraZ,
    photoRotation,
    setPhotoRotation,
    letterContent,
    setLetterContent,
    photoScale,
    setPhotoScale
  };
};
