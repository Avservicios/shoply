// Lo que comparten los formularios del panel de comercios y de los envíos.
import { useState } from 'react';
import { C, Campo, texto } from './ui.jsx';
import { tr } from '../lib/idioma.js';

export const columna = { display: 'flex', flexDirection: 'column', gap: 10 };
export const enlace = { minHeight: 44, minWidth: 44, padding: '0 8px', flex: 'none', font: texto(600, 15), color: C.acentoTexto };
const UBICACION = { 1: 'ubicacion', 2: 'ubicacion', 3: 'ubicacion', imprecisa: 'imprecisa' };
const FALLAS = {
  ubicacion: 'No pudimos ubicarte. Revisá el permiso de ubicación y probá de nuevo.',
  imprecisa: 'Tu celular no nos da una ubicación exacta. Prendé el GPS o acercate a la puerta y probá de nuevo.',
  P0002: 'Ese local ya tiene un responsable en Shoply.',
  54001: 'Ya tenés 3 ofertas publicadas. Quitá una para sumar otra.',
  54002: 'Ya tenés 3 descuentos. Quitá uno para sumar otro.',
  SH005: 'Ese código ya se usó o venció.',
  54000: 'Llegaste al máximo de 500 productos. Quitá alguno para sumar otro.',
  SH010: 'Ese comercio no está llevando pedidos hasta tu casa.',
  SH011: 'Ya tenés un pedido en curso en ese comercio.',
  SH012: 'El pedido cambió mientras tanto. Fijate cómo quedó.',
  SH013: 'Llegaste al máximo de 10 pedidos por día.',
};

// Manda algo a la base, avisa cómo salió y no deja tocar dos veces.
export function useEnvio() {
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState(null); // { mal, texto }
  const hacer = async (f, listo) => {
    if (enviando) return false;
    setEnviando(true);
    setAviso(null);
    try {
      await f();
      if (listo) setAviso({ texto: listo });
      return true;
    } catch (e) {
      console.error('[formulario]', e);
      setAviso({ mal: true, texto: tr(FALLAS[UBICACION[e.code] || e.code] || 'No pudimos guardarlo. Revisá la conexión y probá de nuevo.') });
      return false;
    } finally { setEnviando(false); }
  };
  return { enviando, hacer, limpiar: () => setAviso(null), aviso: aviso && <div role={aviso.mal ? 'alert' : 'status'} style={{ font: texto(600, 15, 1.35), color: aviso.mal ? C.error : C.texto }}>{aviso.texto}</div> };
}

export const Dato = ({ rotulo, ...p }) => (
  <label style={{ display: 'block' }}>
    <span style={{ display: 'block', font: texto(600, 15), marginBottom: 4 }}>{rotulo}</span>
    <Campo etiqueta={rotulo} {...p} />
  </label>
);
