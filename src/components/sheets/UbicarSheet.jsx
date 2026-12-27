import { useEffect, useState } from 'react';
import { Boton, BotonGrande, C, Campo, Hoja, Icono, Nota, texto } from '../ui.jsx';
import { tr } from '../../lib/idioma.js';

const FALLAS = {
  ubicacion: 'No pudimos ubicarte. Revisá el permiso de ubicación y probá de nuevo.',
  imprecisa: 'Tu celular no nos da una ubicación exacta. Prendé el GPS o acercate a la puerta y probá de nuevo.',
  red: 'No pudimos guardar el comercio. Revisá la conexión y probá de nuevo.',
};

// Une un comercio de la casa con su lugar en el mapa, para compartir y comparar precios.
export default function UbicarSheet({ comercio, onBuscar, onElegir, onClose }) {
  const [paso, setPaso] = useState('inicio'); // inicio | buscando | elegir | guardando
  const [falla, setFalla] = useState('');
  const [sitio, setSitio] = useState(null); // { pos, locales }
  const [nombre, setNombre] = useState('');
  const open = !!comercio;

  useEffect(() => {
    if (!open) return;
    setPaso('inicio');
    setFalla('');
    setSitio(null);
    setNombre(comercio.name);
  }, [open, comercio && comercio.id]);

  const buscar = async () => {
    setFalla('');
    setPaso('buscando');
    try {
      setSitio(await onBuscar());
      setPaso('elegir');
    } catch (e) {
      setFalla([1, 2, 3].includes(e.code) ? 'ubicacion' : e.code === 'imprecisa' ? 'imprecisa' : 'red');
      setPaso('inicio');
    }
  };
  const elegir = async local => {
    if (!local && nombre.trim().length < 2) return;
    setFalla('');
    setPaso('guardando');
    try { await onElegir(comercio, sitio.pos, nombre.trim(), local); } catch (e) { setFalla('red'); setPaso('elegir'); }
  };

  return (
    <Hoja open={open} titulo={comercio ? tr('Ubicar {0}', comercio.name) : ''} onClose={onClose}>
      {falla && <div role="alert" style={{ font: texto(500, 15, 1.4), color: C.error, marginBottom: 10 }}>{tr(FALLAS[falla])}</div>}
      {(paso === 'inicio' || paso === 'buscando') && (
        <>
          <Nota style={{ marginBottom: 14 }}>
            {tr('Hacelo cuando estés en el comercio. Guardamos este lugar en el mapa para que las casas que participan comparen sus precios.')}
          </Nota>
          <BotonGrande onClick={buscar} disabled={paso === 'buscando'}>
            <Icono n="pin" s={22} />{paso === 'buscando' ? tr('Buscando…') : tr('Estoy acá ahora')}
          </BotonGrande>
        </>
      )}
      {(paso === 'elegir' || paso === 'guardando') && sitio && (
        <>
          {sitio.locales.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <Nota style={{ marginBottom: 6 }}>{tr('¿Es alguno de estos?')}</Nota>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {sitio.locales.map(l => (
                  <Boton key={l.id} disabled={paso === 'guardando'} onClick={() => elegir(l.id)}
                    style={{ minHeight: 48, padding: '4px 16px', borderRadius: 18, background: C.fondo, justifyContent: 'space-between', gap: 10, font: texto(600, 16, 1.25), textAlign: 'left' }}>
                    <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{l.nombre}</span>
                    <span style={{ font: texto(400, 14), color: C.gris, flex: 'none' }}>{l.metros} m</span>
                  </Boton>
                ))}
              </div>
            </div>
          )}
          <form onSubmit={e => { e.preventDefault(); elegir(null); }}>
            <Nota style={{ marginBottom: 6 }}>{sitio.locales.length ? tr('Si es otro, ponele un nombre:') : tr('¿Con qué nombre lo ven los demás? Por ejemplo, "Chino de Mitre".')}</Nota>
            <Campo etiqueta={tr('Nombre del comercio')} value={nombre} maxLength={60} onChange={e => setNombre(e.target.value)} />
            <BotonGrande type="submit" onClick={undefined} disabled={paso === 'guardando' || nombre.trim().length < 2} style={{ marginTop: 10 }}>
              {paso === 'guardando' ? tr('Guardando…') : tr('Guardar comercio')}
            </BotonGrande>
          </form>
        </>
      )}
    </Hoja>
  );
}
