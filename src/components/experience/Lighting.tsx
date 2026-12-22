export default function Lighting({ ambient = 2, keyLight = 2.5 }) {
  return (
    <>
      <hemisphereLight args={['#f5f8ff', '#e4c9ad', ambient]} />
      <directionalLight position={[-2, 4, 2]} intensity={keyLight} color="#fff4e3"
        castShadow shadow-mapSize={[2048, 2048]} shadow-normalBias={0.002}
        shadow-camera-left={-3} shadow-camera-right={3}
        shadow-camera-top={3} shadow-camera-bottom={-3} shadow-camera-far={12} />
    </>
  );
}
