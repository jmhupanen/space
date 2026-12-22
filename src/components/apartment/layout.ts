// One scene unit is one metre. Y is up, with the finished floor at Y = 0.
export const desk = {
  width: 1.2,
  depth: 0.6,
  thickness: 0.034,
  legHeight: 0.7,
  z: -1.5,
};

export const tabletopY = desk.legHeight + desk.thickness;
export const monitorWidth = 0.61;
export const monitorZ = desk.z - 0.1;

// The GLB's screen centre is 2.126 model units above the feet at 4.5 units wide.
export const screenY = tabletopY + monitorWidth * 2.126 / 4.5;
