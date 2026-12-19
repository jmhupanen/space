import { Grid } from '@react-three/drei';

export default function Environment({ background = '#171d2a', grid = true }) {
  return (
    <>
      <color attach="background" args={[background]} />
      {grid && (
        <Grid infiniteGrid fadeDistance={22} cellColor="#313b50"
          sectionColor="#43506a" sectionSize={2} />
      )}
    </>
  );
}
