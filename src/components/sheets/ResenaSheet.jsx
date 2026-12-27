import { useEffect, useState } from 'react';
import { fmt, hastaCuando } from '../../lib/format.js';
import { alto, Boton, BotonConDato, C, Estrellas, Hoja, Icono, Nota, Puntaje, texto } from '../ui.jsx';
import { tr } from '../../lib/idioma.js';

const MAX = 300;
const chico = { minHeight: 44, minWidth: 44, padding: '0 8px', marginRight: -4, flex: 'none', font: texto(600, 15) };

// Lo que cargó el propio comercio desde su panel.
function DelLocal({ d }) {
  const [ver, setVer] = useState(false);
  const renglon = { display: 'flex', alignItems: 'center', gap: 10, minHeight: 32, font: texto(400, 15, 1.35), overflowWrap: 'anywhere' };
  const icono = n => <span style={{ color: C.acentoTexto }}><Icono n={n} s={20} /></span>;
  if (!d.telefono && !d.horario && !d.direccion && !d.precios?.length) return null;
  return (
    <div style={{ borderTop: `1px solid ${C.linea}`, paddingTop: 8 }}>
      {d.direccion && <div style={renglon}>{icono('pin')}<span style={{ minWidth: 0 }}>{d.direccion}</span></div>}
      {d.horario && <div style={renglon}>{icono('reloj')}<span style={{ minWidth: 0 }}>{d.horario}</span></div>}
      {d.telefono && <a href={'tel:' + d.telefono.replace(/[^\d+]/g, '')} style={{ ...renglon, minHeight: 44, color: C.texto }}>{icono('telefono')}<span style={{ minWidth: 0, textDecoration: 'underline', textUnderlineOffset: 3 }}>{d.telefono}</span></a>}
      {d.precios?.length > 0 && (
        <>
          <button type="button" aria-expanded={ver} onClick={() => setVer(!ver)} style={{ width: '100%', minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', color: C.texto, font: texto(600, 16) }}>
            <span>{tr('Precios del comercio ({0})', d.precios.length)}</span><span style={{ transform: ver ? 'rotate(180deg)' : 'none' }}><Icono n="abajo" s={20} /></span>
          </button>
          {ver && d.precios.map((p, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderTop: `1px solid ${C.linea}`, font: texto(400, 15, 1.35) }}>
              <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{p.nombre}</span>
              <span style={{ fontWeight: 600, flex: 'none' }}>{fmt(p.precio)}{p.unidad !== 'u' && ' / ' + p.unidad}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

// Puntuación y reseñas de un comercio. datos: { estado, puede, publica, resenas }
export default function ResenaSheet({ open, comercio, datos, inicial, onEnviar, onBorrar, onDenunciar, onReintentar, onClose }) {
  const d = datos || {}, lista = d.resenas || [];
  const mia = lista.find(r => r.mia), otras = lista.filter(r => !r.mia);
  const [puntaje, setPuntaje] = useState(0);
  const [opinion, setOpinion] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [denunciadas, setDenunciadas] = useState([]);
  const [confirma, setConfirma] = useState(null); // 'borrar' o el id de la reseña a denunciar

  useEffect(() => { if (open) { setAviso(''); setDenunciadas([]); setConfirma(null); } }, [open, comercio]);
  useEffect(() => {
    if (!open) return;
    setPuntaje(inicial || (mia ? mia.puntaje : 0));
    setOpinion(mia && mia.texto ? mia.texto : '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, comercio, mia && mia.id, inicial]);

  const hacer = async (f, listo, falla) => {
    setEnviando(true);
    setConfirma(null);
    setAviso('');
    const ok = await f().then(() => true, e => { console.error('[resena]', e); return false; });
    setEnviando(false);
    setAviso(ok ? listo : tr('{0} Revisá la conexión y probá de nuevo.', falla));
    return ok;
  };
  const igual = mia && mia.puntaje === puntaje && (mia.texto || '') === opinion.trim();
  const denunciar = id => { setConfirma(null); onDenunciar(id).then(() => setDenunciadas(x => [...x, id]), () => setAviso(tr('No pudimos enviar la denuncia. Revisá la conexión y probá de nuevo.'))); };
  const promedio = lista.length ? lista.reduce((a, r) => a + r.puntaje, 0) / lista.length : 0;

  return (
    <Hoja open={open} titulo={comercio} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: alto(8, 1.4, 12) }}>
        {d.estado === 'buscando' && <Nota>{tr('Buscando reseñas…')}</Nota>}
        {d.estado === 'error' && <Boton onClick={onReintentar} style={{ minHeight: 46, borderRadius: 18, background: C.fondo, font: texto(600, 15) }}>{tr('No pudimos traer las reseñas. Reintentar')}</Boton>}
        {d.estado === 'listo' && (
          <>
            {lista.length > 0 && <Puntaje valor={promedio} cuantas={lista.length} />}
            {d.ofertas && d.ofertas.length > 0 && (
              <section style={{ borderTop: `1px solid ${C.linea}`, paddingTop: 10 }}>
                <h3 style={{ margin: 0, font: texto(600, 16, 1.25) }}>{d.ofertas.length === 1 ? tr('Oferta') : tr('Ofertas')}</h3>
                {d.ofertas.map(o => <div key={o.id} style={{ font: texto(400, 16, 1.4), marginTop: 6, overflowWrap: 'anywhere' }}>{o.texto} <span style={{ fontSize: 14, color: C.gris }}>({hastaCuando(o.hasta)})</span></div>)}
              </section>
            )}
            {d.local && <DelLocal key={comercio} d={d.local} />}
            {d.puede ? (
              <form onSubmit={e => { e.preventDefault(); if (puntaje && !enviando && !igual) hacer(() => onEnviar(puntaje, opinion.trim()), tr('¡Gracias por tu opinión!'), tr('No pudimos guardar tu reseña.')); }}
                style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: lista.length || d.local ? `1px solid ${C.linea}` : 'none', paddingTop: lista.length || d.local ? 12 : 0 }}>
                <h3 style={{ margin: 0, font: texto(600, 16, 1.25) }}>{mia ? tr('Tu reseña') : tr('¿Cómo te fue acá?')}</h3>
                <Estrellas valor={puntaje} onElegir={v => { setPuntaje(v); setAviso(''); }} />
                <textarea value={opinion} onChange={e => { setOpinion(e.target.value); setAviso(''); }} maxLength={MAX} rows={2} placeholder={tr('Contá algo más (opcional)')} aria-label={tr('Tu reseña')}
                  style={{ width: '100%', display: 'block', resize: 'none', border: `1px solid ${C.borde}`, borderRadius: 18, padding: '12px 14px', background: C.campo, boxShadow: C.hundido, color: C.texto, font: texto(400, 16, 1.35) }} />
                <Nota style={{ fontSize: 14, lineHeight: 1.35 }}>{d.publica ? tr('La ven el comercio y otras casas que participan, sin tu nombre.') : tr('Por ahora la ve solo tu casa. Para compartirla, participá de los precios compartidos y ubicá el comercio.')}</Nota>
                {mia && mia.respuesta && <div style={{ font: texto(400, 15, 1.4), overflowWrap: 'anywhere' }}><strong style={{ fontWeight: 600 }}>{tr('Respondió el comercio: ')}</strong>{mia.respuesta}</div>}
                {opinion.length >= MAX - 60 && <Nota style={{ fontSize: 14, lineHeight: 1.35 }}>{MAX - opinion.length === 1 ? tr('Queda 1 letra.') : tr('Quedan {0} letras.', MAX - opinion.length)}</Nota>}
                {aviso && !igual && <div role="status" style={{ font: texto(600, 15, 1.35) }}>{aviso}</div>}
                {/* guardada y sin cambios no hay nada para enviar: el botón vuelve cuando se corrige algo */}
                {!igual && <BotonConDato type="submit" falta={!puntaje ? tr('Elegí las estrellas') : enviando ? tr('Guardando…') : ''}>{mia ? tr('Guardar cambios') : tr('Publicar')}</BotonConDato>}
                {mia && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
                    <span role="status" style={{ flex: 1, minWidth: 0, font: texto(600, 15, 1.35) }}>{confirma === 'borrar' ? tr('¿Borrar tu reseña?') : igual ? aviso || tr('Guardada') : ''}</span>
                    {confirma === 'borrar' ? (
                      <>
                        <Boton onClick={() => setConfirma(null)} style={chico}>{tr('No')}</Boton>
                        <Boton onClick={() => hacer(onBorrar, tr('Borraste tu reseña.'), tr('No pudimos borrarla.'))} style={{ ...chico, color: C.error }}>{tr('Sí, borrar')}</Boton>
                      </>
                    ) : <Boton disabled={enviando} etiqueta={tr('Borrar mi reseña')} onClick={() => setConfirma('borrar')} style={{ ...chico, color: C.gris }}>{tr('Borrar')}</Boton>}
                  </div>
                )}
              </form>
            ) : <Nota>{d.propio ? tr('Es tu comercio: respondé las reseñas desde Ajustes, en Mi comercio.') : tr('Vas a poder puntuarlo cuando cierres una compra acá.')}</Nota>}
            {otras.map(r => (
              <article key={r.id} style={{ borderTop: `1px solid ${C.linea}`, paddingTop: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
                  <Puntaje valor={r.puntaje} />
                  <span style={{ flex: 1, font: texto(400, 14), color: C.gris }}>{r.cuando}{r.de_casa ? tr(' · de tu casa') : ''}</span>
                  {!r.de_casa && r.texto && (denunciadas.includes(r.id) ? <span role="status" style={{ font: texto(400, 14), color: C.gris }}>{tr('Denunciada')}</span>
                    : confirma === r.id ? (
                      <>
                        <Boton onClick={() => setConfirma(null)} style={{ ...chico, fontSize: 14 }}>{tr('No')}</Boton>
                        <Boton onClick={() => denunciar(r.id)} style={{ ...chico, fontSize: 14, color: C.error }}>{tr('Sí, denunciar')}</Boton>
                      </>
                    ) : <Boton onClick={() => setConfirma(r.id)} etiqueta={tr('Denunciar esta reseña')} style={{ ...chico, fontSize: 14, color: C.gris }}>{tr('Denunciar')}</Boton>)}
                </div>
                {r.texto && <div style={{ font: texto(400, 16, 1.4), overflowWrap: 'anywhere' }}>{r.texto}</div>}
                {r.respuesta && <div style={{ font: texto(400, 15, 1.4), marginTop: 6, overflowWrap: 'anywhere' }}><strong style={{ fontWeight: 600 }}>{tr('Respondió el comercio: ')}</strong>{r.respuesta}</div>}
              </article>
            ))}
            {!lista.length && !d.puede && <Nota>{tr('Todavía no tiene reseñas.')}</Nota>}
          </>
        )}
      </div>
    </Hoja>
  );
}
