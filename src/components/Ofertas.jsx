// Ofertas que publican los comercios de la zona (supabase/panel_comercios.sql).
import { useState } from 'react';
import { hastaCuando, aTantos } from '../lib/format.js';
import { RUBROS } from '../lib/rubros.js';
import { Boton, C, Chip, Chips, Icono, Nota, texto } from './ui.jsx';
import { tr } from '../lib/idioma.js';

const chico = { minHeight: 44, minWidth: 44, padding: '0 8px', flex: 'none', font: texto(600, 14), color: C.gris };

function Oferta({ o, primera, onDenunciar }) {
  const [paso, setPaso] = useState(''); // '', pregunta, enviando, lista, error
  const enviar = () => { setPaso('enviando'); onDenunciar(o.id).then(() => setPaso('lista'), e => { console.error('[oferta]', e); setPaso('error'); }); };
  const donde = [o.metros != null ? aTantos(o.metros) : o.de_casa ? tr('comprás ahí') : '', hastaCuando(o.hasta)].filter(Boolean).join(' · ');
  return (
    <article style={{ borderTop: primera ? 'none' : `1px solid ${C.linea}`, padding: '12px 0 4px' }}>
      <div style={{ font: texto(600, 18, 1.3), marginBottom: 2, overflowWrap: 'anywhere' }}>{o.texto}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
        <div style={{ flex: 1, minWidth: 0, font: texto(400, 15, 1.35), color: C.gris, overflowWrap: 'anywhere' }}><span style={{ color: C.texto, fontWeight: 500 }}>{o.nombre}</span> · {donde}</div>
        {!o.propia && !paso && <Boton onClick={() => setPaso('pregunta')} etiqueta={tr('Denunciar la oferta de {0}', o.nombre)} style={chico}>{tr('Denunciar')}</Boton>}
      </div>
      {paso && (
        <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 4, minHeight: 44, font: texto(600, 15, 1.35) }}>
          <span style={{ flex: 1 }}>{{ pregunta: tr('¿Es falsa o engañosa?'), enviando: tr('Enviando…'), lista: tr('Gracias, la vamos a revisar.'), error: tr('No pudimos enviarla. Probá de nuevo.') }[paso]}</span>
          {(paso === 'pregunta' || paso === 'error') && (
            <>
              <Boton onClick={() => setPaso('')} style={chico}>{tr('No')}</Boton>
              <Boton onClick={enviar} style={{ ...chico, color: C.error }}>{tr('Sí, denunciar')}</Boton>
            </>
          )}
        </div>
      )}
    </article>
  );
}

// ofertas: null mientras se buscan. zona: el selector de dónde buscar.
export function ListaOfertas({ ofertas, error, zona, enLista, onReintentar, onDenunciar, onEnLista }) {
  const [filtro, setFiltro] = useState('');
  const hay = ofertas && ofertas.length > 0;
  const rubros = hay ? Object.keys(RUBROS).filter(r => ofertas.some(o => o.rubro === r)) : [];
  const rubro = rubros.includes(filtro) ? filtro : ''; // al cambiar de zona puede no haber más de ese rubro
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {zona}
      {!ofertas && !error && <Nota>{tr('Buscando ofertas…')}</Nota>}
      {error && <Boton onClick={onReintentar} style={{ minHeight: 46, borderRadius: 18, background: C.fondo, font: texto(600, 15) }}>{tr('No pudimos traer las ofertas. Reintentar')}</Boton>}
      {rubros.length > 1 && (
        <Chips>
          {['', ...rubros].map(r => <Chip key={r} activo={rubro === r} aria-pressed={rubro === r} onClick={() => setFiltro(r)} style={rubro === r ? undefined : { background: C.fondo }}>{r ? tr(RUBROS[r]) : tr('Todas')}</Chip>)}
        </Chips>
      )}
      {hay && <div>{ofertas.filter(o => !rubro || o.rubro === rubro).map((o, i) => <Oferta key={o.id} o={o} primera={!i} onDenunciar={onDenunciar} />)}</div>}
      {ofertas && !hay && (
        <div>
          <div style={{ font: texto(600, 17, 1.35) }}>{tr('No hay ofertas en esta zona')}</div>
          <Nota style={{ lineHeight: 1.4 }}>{tr('Probá con más kilómetros o en otro lugar. Cuando un comercio publique una, la vas a ver acá.')}</Nota>
        </div>
      )}
      {hay && <Boton onClick={() => onEnLista(!enLista)} style={{ ...chico, alignSelf: 'center', fontSize: 15 }}>{enLista ? tr('No mostrarlas en la Lista') : tr('Mostrarlas en la Lista')}</Boton>}
    </div>
  );
}

// El renglón de la pantalla Lista: arriba si hay alguna sin ver, al final si ya se vieron.
export function AvisoOfertas({ ofertas, nuevas, onAbrir }) {
  const n = nuevas || ofertas.length;
  return (
    <button type="button" onClick={onAbrir} aria-haspopup="dialog"
      style={{ flex: 'none', width: '100%', minHeight: 48, padding: '6px 14px 6px 16px', display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', cursor: 'pointer', borderRadius: 18, color: C.texto, background: nuevas ? C.acentoSuave : 'transparent' }}>
      <span style={{ flex: 1, minWidth: 0, font: texto(600, 15, 1.3) }}>{n}{nuevas ? (n === 1 ? tr(' oferta nueva cerca') : tr(' ofertas nuevas cerca')) : (n === 1 ? tr(' oferta cerca') : tr(' ofertas cerca'))}</span>
      <span style={{ transform: 'rotate(-90deg)', flex: 'none' }}><Icono n="abajo" s={20} /></span>
    </button>
  );
}
