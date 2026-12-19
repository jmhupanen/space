import Desktop from '../computer/Desktop';
import { useExperience } from '../experience/store';

export default function Apartment() {
  const focus = useExperience(state => state.focus);
  return <Desktop onClick={event => {
    if (event.delta < 5) focus();
  }} />;
}
