export default function Lighting({ ambient = 2, keyLight = 2.5 }) {
  return (
    <>
      <ambientLight intensity={ambient} />
      <directionalLight position={[4, 6, 3]} intensity={keyLight} />
    </>
  );
}
