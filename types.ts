
export interface DecorationPhoto {
  id: string;
  url: string;           // data: URL before saving, public storage URL after
  path?: string;         // storage path once uploaded
  position: [number, number, number];
  rotation: [number, number, number];
}

export interface HandGestureState {
  x: number;
  y: number;
  isActive: boolean;
}

export interface TreeState {
  rotationY: number;
  cameraY: number;
}
