import { PantallaIngreso } from './AuthScreen.jsx';
import { Campo } from './ui.jsx';

export default function NuevaPasswordScreen({ pass1, pass2, error, onPass1, onPass2, onGuardar }) {
  return (
    <PantallaIngreso titulo="Elegí una contraseña nueva" error={error} onEnviar={onGuardar} accion="Guardar contraseña">
      <Campo value={pass1} onChange={onPass1} placeholder="Contraseña nueva" type="password" autoComplete="new-password" />
      <Campo value={pass2} onChange={onPass2} placeholder="Repetí la contraseña" type="password" autoComplete="new-password" />
    </PantallaIngreso>
  );
}
