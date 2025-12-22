
export interface DecorationPhoto {
  id: string;
  url: string;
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
