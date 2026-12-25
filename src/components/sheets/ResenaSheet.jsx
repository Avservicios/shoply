import { useEffect, useState } from 'react';
import { alto, Boton, BotonConDato, C, Estrellas, Hoja, Nota, Puntaje, texto } from '../ui.jsx';

const MAX = 300;
const chico = { minHeight: 44, minWidth: 44, padding: '0 8px', marginRight: -4, flex: 'none', font: texto(600, 15) };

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
    setAviso(ok ? listo : falla + ' Revisá la conexión y probá de nuevo.');
    return ok;
  };
  const igual = mia && mia.puntaje === puntaje && (mia.texto || '') === opinion.trim();
  const denunciar = id => { setConfirma(null); onDenunciar(id).then(() => setDenunciadas(x => [...x, id]), () => setAviso('No pudimos enviar la denuncia. Revisá la conexión y probá de nuevo.')); };
  const promedio = lista.length ? lista.reduce((a, r) => a + r.puntaje, 0) / lista.length : 0;

  return (
    <Hoja open={open} titulo={comercio} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: alto(8, 1.4, 12) }}>
        {d.estado === 'buscando' && <Nota>Buscando reseñas…</Nota>}
        {d.estado === 'error' && <Boton onClick={onReintentar} style={{ minHeight: 46, borderRadius: 18, background: C.fondo, font: texto(600, 15) }}>No pudimos traer las reseñas. Reintentar</Boton>}
        {d.estado === 'listo' && (
          <>
            {lista.length > 0 && <Puntaje valor={promedio} cuantas={lista.length} />}
            {d.puede ? (
              <form onSubmit={e => { e.preventDefault(); if (puntaje && !enviando && !igual) hacer(() => onEnviar(puntaje, opinion.trim()), '¡Gracias por tu opinión!', 'No pudimos guardar tu reseña.'); }}
                style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: lista.length ? `1px solid ${C.linea}` : 'none', paddingTop: lista.length ? 12 : 0 }}>
                <h3 style={{ margin: 0, font: texto(600, 16, 1.25) }}>{mia ? 'Tu reseña' : '¿Cómo te fue acá?'}</h3>
                <Estrellas valor={puntaje} onElegir={v => { setPuntaje(v); setAviso(''); }} />
                <textarea value={opinion} onChange={e => { setOpinion(e.target.value); setAviso(''); }} maxLength={MAX} rows={2} placeholder="Contá algo más (opcional)" aria-label="Tu reseña"
                  style={{ width: '100%', display: 'block', resize: 'none', border: `1px solid ${C.borde}`, borderRadius: 18, padding: '12px 14px', background: C.campo, boxShadow: C.hundido, color: C.texto, font: texto(400, 16, 1.35) }} />
                <Nota style={{ fontSize: 14, lineHeight: 1.35 }}>{d.publica ? 'La ven otras casas que participan, sin tu nombre.' : 'Por ahora la ve solo tu casa. Para compartirla, participá de los precios compartidos y ubicá el comercio.'}</Nota>
                {opinion.length >= MAX - 60 && <Nota style={{ fontSize: 14, lineHeight: 1.35 }}>{MAX - opinion.length === 1 ? 'Queda 1 letra.' : `Quedan ${MAX - opinion.length} letras.`}</Nota>}
                {aviso && !igual && <div role="status" style={{ font: texto(600, 15, 1.35) }}>{aviso}</div>}
                {/* guardada y sin cambios no hay nada para enviar: el botón vuelve cuando se corrige algo */}
                {!igual && <BotonConDato type="submit" falta={!puntaje ? 'Elegí las estrellas' : enviando ? 'Guardando…' : ''}>{mia ? 'Guardar cambios' : 'Publicar'}</BotonConDato>}
                {mia && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
                    <span role="status" style={{ flex: 1, minWidth: 0, font: texto(600, 15, 1.35) }}>{confirma === 'borrar' ? '¿Borrar tu reseña?' : igual ? aviso || 'Guardada' : ''}</span>
                    {confirma === 'borrar' ? (
                      <>
                        <Boton onClick={() => setConfirma(null)} style={chico}>No</Boton>
                        <Boton onClick={() => hacer(onBorrar, 'Borraste tu reseña.', 'No pudimos borrarla.')} style={{ ...chico, color: C.error }}>Sí, borrar</Boton>
                      </>
                    ) : <Boton disabled={enviando} etiqueta="Borrar mi reseña" onClick={() => setConfirma('borrar')} style={{ ...chico, color: C.gris }}>Borrar</Boton>}
                  </div>
                )}
              </form>
            ) : <Nota>Vas a poder puntuarlo cuando cierres una compra acá.</Nota>}
            {otras.map(r => (
              <article key={r.id} style={{ borderTop: `1px solid ${C.linea}`, paddingTop: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
                  <Puntaje valor={r.puntaje} />
                  <span style={{ flex: 1, font: texto(400, 14), color: C.gris }}>{r.cuando}{r.de_casa ? ' · de tu casa' : ''}</span>
                  {!r.de_casa && r.texto && (denunciadas.includes(r.id) ? <span role="status" style={{ font: texto(400, 14), color: C.gris }}>Denunciada</span>
                    : confirma === r.id ? (
                      <>
                        <Boton onClick={() => setConfirma(null)} style={{ ...chico, fontSize: 14 }}>No</Boton>
                        <Boton onClick={() => denunciar(r.id)} style={{ ...chico, fontSize: 14, color: C.error }}>Sí, denunciar</Boton>
                      </>
                    ) : <Boton onClick={() => setConfirma(r.id)} etiqueta="Denunciar esta reseña" style={{ ...chico, fontSize: 14, color: C.gris }}>Denunciar</Boton>)}
                </div>
                {r.texto && <div style={{ font: texto(400, 16, 1.4), overflowWrap: 'anywhere' }}>{r.texto}</div>}
              </article>
            ))}
            {!lista.length && !d.puede && <Nota>Todavía no tiene reseñas.</Nota>}
          </>
        )}
      </div>
    </Hoja>
  );
}
