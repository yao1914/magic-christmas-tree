
import { useState, useEffect, useRef } from 'react';
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval';
import { DecorationPhoto } from './types';
import type { TreeData } from './lib/treeApi';

const DRAFT_KEY = 'xmas-tree-draft';

interface Draft extends TreeData {
  treeId: string | null;
  savedSignature: string | null;
}

/** Removes the work-in-progress copy kept in this browser. */
export const clearLocalDraft = () => idbDel(DRAFT_KEY);

const signatureOf = (t: TreeData) =>
  JSON.stringify([t.title, t.letter, t.settings, t.photos.map((p) => [p.id, p.url.slice(0, 64)])]);

/** persistDraft: keep the work-in-progress in the browser (IndexedDB) so a refresh or sign-in doesn't lose it. */
export const useTreeStore = (persistDraft = false) => {
  const [treeId, setTreeId] = useState<string | null>(null);
  const [title, setTitle] = useState('My Christmas Tree');
  const [savedSignature, setSavedSignature] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(!persistDraft);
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

  const getTreeData = (): TreeData => ({
    title,
    letter: letterContent,
    photos,
    settings: { photoScale, photoRotation },
  });

  /** Replace everything with a saved / shared tree. */
  const loadTree = (data: TreeData, id: string | null) => {
    setTreeId(id);
    setTitle(data.title);
    setLetterContent(data.letter ?? '');
    setPhotos(data.photos ?? []);
    setPhotoScale(data.settings?.photoScale ?? 1);
    setPhotoRotation(data.settings?.photoRotation ?? 0);
    setSavedSignature(id ? signatureOf(data) : null);
  };

  /** Start a brand-new empty tree. */
  const resetTree = () => {
    loadTree({ title: 'My Christmas Tree', letter: '', photos: [], settings: { photoScale: 1, photoRotation: 0 } }, null);
  };

  /** Call after a successful save. */
  const markSaved = (id: string, savedPhotos: DecorationPhoto[]) => {
    setTreeId(id);
    setPhotos(savedPhotos);
    setSavedSignature(signatureOf({ ...getTreeData(), photos: savedPhotos }));
  };

  const currentSignature = signatureOf(getTreeData());
  const isEmpty = photos.length === 0 && !letterContent;
  const isDirty = savedSignature === null ? !isEmpty : savedSignature !== currentSignature;

  // --- Local draft (IndexedDB) ---
  const restored = useRef(false);
  useEffect(() => {
    if (!persistDraft || restored.current) return;
    restored.current = true;
    idbGet<Draft>(DRAFT_KEY)
      .then((d) => {
        if (d) {
          loadTree(d, d.treeId);
          setSavedSignature(d.savedSignature);
        }
      })
      .finally(() => setHydrated(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persistDraft]);

  useEffect(() => {
    if (!persistDraft || !hydrated) return;
    const t = setTimeout(() => {
      const draft: Draft = { ...getTreeData(), treeId, savedSignature };
      idbSet(DRAFT_KEY, draft).catch((e) => console.warn('Draft not saved locally', e));
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persistDraft, hydrated, currentSignature, treeId, savedSignature]);

  return {
    treeId,
    title,
    setTitle,
    isDirty,
    isEmpty,
    hydrated,
    getTreeData,
    loadTree,
    resetTree,
    markSaved,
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
