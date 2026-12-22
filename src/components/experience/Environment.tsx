import { Grid } from '@react-three/drei';

export default function Environment({ background = '#171d2a', grid = false }) {
  return (
    <>
      <color attach="background" args={[background]} />
      {grid && (
        <Grid position-y={0.001} args={[4, 4]} fadeDistance={6} cellColor="#313b50"
          sectionColor="#43506a" sectionSize={1} />
      )}
    </>
  );
}
