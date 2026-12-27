// Canjear puntos por descuentos de los comercios (supabase/panel_comercios.sql). Va dentro de "Mis puntos".
import { useState } from 'react';
import { hastaCuando, hoyISO, aTantos } from '../lib/format.js';
import { Boton, C, Nota, texto } from './ui.jsx';
import { tr } from '../lib/idioma.js';

const FALLAS = {
  SH001: 'No te alcanzan los puntos.',
  SH002: 'Se acabaron los de este mes.',
  SH003: 'Ya canjeaste 2 este mes. El mes que viene podés de nuevo.',
  SH004: 'Ya canjeaste este descuento este mes.',
  SH005: 'Ese descuento ya no está disponible.',
};
const titulo = { margin: 0, font: texto(600, 17, 1.3) };

function Codigo({ k, ocupado, onDevolver }) {
  return (
    <article style={{ borderRadius: 18, background: C.acentoSuave, padding: '12px 14px 4px' }}>
      <div style={{ font: texto(600, 16, 1.3), overflowWrap: 'anywhere' }}>{k.titulo}</div>
      <div style={{ font: texto(400, 15, 1.35), overflowWrap: 'anywhere' }}>{k.comercio} · {hastaCuando(hoyISO(new Date(k.vence_en)))}</div>
      <div aria-label={tr('Código {0}', k.codigo.split('').join(' '))} style={{ font: texto(700, 32, 1.2), letterSpacing: 3, margin: '8px 0 2px', userSelect: 'all' }}>{k.codigo.slice(0, 3)} {k.codigo.slice(3)}</div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44 }}>
        <span style={{ font: texto(400, 15, 1.35) }}>{tr('Mostralo en la caja')}</span>
        <Boton disabled={ocupado} onClick={() => onDevolver(k)} etiqueta={tr('No voy a usar {0}', k.titulo)} style={{ minHeight: 44, padding: '0 4px', flex: 'none', font: texto(600, 15), color: C.texto }}>{tr('No lo voy a usar')}</Boton>
      </div>
    </article>
  );
}

// descuentos: null mientras se buscan o si no hay conexión. zona: el selector de dónde buscar.
export function Descuentos({ puntos, descuentos, error, zona, hacer }) {
  const [ocupado, setOcupado] = useState('');
  const [aviso, setAviso] = useState(null); // { mal, texto }
  const correr = async (que, f, listo) => {
    if (ocupado) return;
    setOcupado(que);
    setAviso(null);
    try { await f(); if (listo) setAviso({ texto: listo }); } catch (e) {
      console.warn('[descuentos]', e.message);
      setAviso({ mal: true, texto: tr(FALLAS[e.code] || 'No pudimos hacerlo. Revisá la conexión y probá de nuevo.') });
    }
    setOcupado('');
  };
  const canjear = d => hacer.confirmar(tr('¿Canjear {0} puntos por "{1}" en {2}? Tenés 7 días para usarlo.', d.puntos, d.titulo, d.nombre),
    () => correr(d.id, () => hacer.canjear(d.id), tr('Listo. El código está arriba.')), { textoConfirmar: tr('Canjear'), textoCancelar: tr('Cancelar') });
  const devolver = k => hacer.confirmar(tr('¿Devolver el código de "{0}"? Recuperás {1} puntos.', k.titulo, k.puntos),
    () => correr(k.id, () => hacer.devolver(k.id), tr('Recuperaste los puntos.')), { textoConfirmar: tr('Devolver'), textoCancelar: tr('Cancelar') });
  const hay = descuentos && descuentos.length > 0, tope = puntos.canjes_quedan === 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: '12px 0 18px' }}>
      {puntos.codigos.filter(k => new Date(k.vence_en) > new Date()).map(k => <Codigo key={k.id} k={k} ocupado={!!ocupado} onDevolver={devolver} />)}
      {aviso && <div role={aviso.mal ? 'alert' : 'status'} style={{ font: texto(600, 15, 1.35), color: aviso.mal ? C.error : C.texto }}>{aviso.texto}</div>}
      <section>
        <h3 style={titulo}>{tr('Descuentos para canjear')}</h3>
        {zona}
        {!descuentos && !error && <Nota>{tr('Buscando descuentos…')}</Nota>}
        {error && <Boton onClick={hacer.reintentar} style={{ width: '100%', minHeight: 46, marginTop: 8, borderRadius: 18, background: C.fondo, font: texto(600, 15) }}>{tr('No pudimos traerlos. Reintentar')}</Boton>}
        {hay && <Nota style={{ lineHeight: 1.35 }}>{tope ? tr('Ya canjeaste 2 este mes. El mes que viene podés de nuevo.') : puntos.canjes_quedan === 1 ? tr('Te queda 1 canje este mes.') : tr('Podés canjear 2 por mes.')}</Nota>}
        {descuentos && !hay && <Nota style={{ lineHeight: 1.4 }}>{tr('Ningún comercio de esta zona ofrece descuentos por ahora. Probá con más kilómetros o en otro lugar. Tus puntos no vencen.')}</Nota>}
        {hay && descuentos.map((d, i) => {
          const falta = d.puntos - puntos.total;
          const no = d.ya ? tr('Canjeado') : !d.quedan ? tr('Agotado') : falta > 0 ? tr('Faltan {0}', falta) : '';
          return (
            <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderTop: i ? `1px solid ${C.linea}` : 'none' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ font: texto(600, 16, 1.3), overflowWrap: 'anywhere' }}>{d.titulo}</div>
                <div style={{ font: texto(400, 15, 1.35), color: C.gris, overflowWrap: 'anywhere' }}>{d.nombre}{d.metros != null && ' · ' + aTantos(d.metros)}</div>
                <div style={{ font: texto(500, 15, 1.35) }}>{tr('{0} puntos', d.puntos)}</div>
              </div>
              {no || tope ? <span style={{ flex: 'none', font: texto(500, 15), color: C.gris }}>{no}</span>
                : <Boton disabled={!!ocupado} onClick={() => canjear(d)} etiqueta={tr('Canjear {0} en {1}', d.titulo, d.nombre)} style={{ flex: 'none', minHeight: 44, padding: '0 16px', borderRadius: 22, background: C.acento, color: C.sobreAcento, font: texto(600, 15) }}>{ocupado === d.id ? tr('Canjeando…') : tr('Canjear')}</Boton>}
            </div>
          );
        })}
      </section>
    </div>
  );
}
