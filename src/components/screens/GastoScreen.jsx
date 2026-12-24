import { Barra, C, Cuerpo, Encabezado, InsigniaCat, Subtitulo, Tarjeta, Titulo, texto } from '../ui.jsx';

function Compras({ titulo, filas, vacio }) {
  if (!filas.length && !vacio) return null;
  return (
    <section style={{ flex: 'none' }}>
      <Subtitulo style={{ margin: '0 4px 10px' }}>{titulo}</Subtitulo>
      <Tarjeta style={{ padding: '4px 18px' }}>
        {filas.map((f, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 68, borderTop: i ? `1px solid ${C.linea}` : 'none' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ font: texto(600, 17), overflowWrap: 'anywhere' }}>{f.title}</div>
              <div style={{ font: texto(400, 14, 1.4), color: C.gris }}>{f.sub}</div>
            </div>
            <div style={{ font: texto(600, 17), flex: 'none' }}>{f.total}</div>
          </div>
        ))}
        {!filas.length && <div style={{ font: texto(400, 16, 1.5), color: C.gris, padding: '16px 0' }}>{vacio}</div>}
      </Tarjeta>
    </section>
  );
}

export default function GastoScreen({ mes, totalMesLabel, ahorroNota, compraCurso, tiles, sesiones, historial }) {
  return (
    <>
      <Encabezado>
        <Titulo>Gasto de la casa</Titulo>
        <div style={{ font: texto(400, 16), color: C.sobreCabSuave, marginTop: 14 }}>{mes}</div>
        <div style={{ font: texto(700, 44, 1.2), letterSpacing: '-1px' }}>{totalMesLabel}</div>
        <div style={{ font: texto(400, 15), color: C.sobreCabSuave, marginTop: 2 }}>{ahorroNota}</div>
      </Encabezado>
      <Cuerpo>
        {tiles.length > 0 && (
          <section style={{ flex: 'none' }}>
            <Subtitulo style={{ margin: '0 4px 10px' }}><span style={{ flex: 1 }}>Hoy por categoría</span><span>{compraCurso}</span></Subtitulo>
            <Tarjeta style={{ padding: '18px 18px', display: 'flex', flexDirection: 'column', gap: 18 }}>
              {tiles.map(t => (
                <div key={t.name} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <InsigniaCat nombre={t.name} color={t.color} iniciales={t.initials} lado={46} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, font: texto(600, 17), marginBottom: 6 }}><span>{t.name}</span><span>{t.total}</span></div>
                    <Barra pct={t.pct} color={C.texto} alto={8} />
                    <div style={{ font: texto(400, 14), color: C.gris, marginTop: 4 }}>{t.share}</div>
                  </div>
                </div>
              ))}
            </Tarjeta>
          </section>
        )}
        <Compras titulo="Compras de hoy" filas={sesiones} />
        <Compras titulo="Compras anteriores" filas={historial} vacio="Cuando cierres compras, las vas a ver acá." />
      </Cuerpo>
    </>
  );
}
