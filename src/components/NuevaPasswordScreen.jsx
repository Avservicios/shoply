import { PantallaIngreso } from './AuthScreen.jsx';
import { Campo } from './ui.jsx';
import { tr } from '../lib/idioma.js';

export default function NuevaPasswordScreen({ pass1, pass2, error, onPass1, onPass2, onGuardar }) {
  return (
    <PantallaIngreso titulo={tr('Elegí una contraseña nueva')} error={error} onEnviar={onGuardar} accion={tr('Guardar contraseña')}>
      <Campo value={pass1} onChange={onPass1} placeholder={tr('Contraseña nueva')} type="password" autoComplete="new-password" />
      <Campo value={pass2} onChange={onPass2} placeholder={tr('Repetí la contraseña')} type="password" autoComplete="new-password" />
    </PantallaIngreso>
  );
}
