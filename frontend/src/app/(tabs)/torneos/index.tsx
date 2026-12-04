import { useSesion } from '@/context/SesionContext';
import MisTorneosScreen from '@/features/torneos/screens/MisTorneosScreen';
import TorneosDisponiblesScreen from '@/features/torneos/screens/TorneosDisponiblesScreen';
export default function TorneosTab() {
  const { rolActivo, puedeOrganizar } = useSesion();
  return rolActivo === 'organizador' && puedeOrganizar ? <MisTorneosScreen /> : <TorneosDisponiblesScreen />;
}
