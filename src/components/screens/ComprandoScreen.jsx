import { useState } from 'react';
import ComprandoGondola from './ComprandoGondola.jsx';
import { useApariencia } from '../../lib/tema.js';
import { Barra, Boton, BotonGrande, C, Cuerpo, Encabezado, FilaProducto, Icono, Tarjeta, YaComprados, texto } from '../ui.jsx';

export default function ComprandoScreen(props) {
  return useApariencia().tema === 'gondola' ? <ComprandoGondola {...props} /> : <ComprandoShoply {...props} />;
}

function ComprandoShoply({
  comercioActual, onOpenStoreSheet, excedido, restanteLabel, pct, totalLabel, presupuestoMonto, avanceNota,
  avisoVisible, avisoTexto, onCerrarAviso, compraItems, comprados, onCerrarCompra,
}) {
  const [verComprados, setVerComprados] = useState(false);
  return (
    <>
      <Encabezado style={{ paddingBottom: 58, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <Boton onClick={onOpenStoreSheet} style={{ minHeight: 46, maxWidth: '100%', padding: '0 16px', borderRadius: 23, background: C.cabBoton, color: C.sobreCabBoton, gap: 8, font: texto(600, 16) }}>
          <Icono n="pin" s={20} />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Comprando en {comercioActual}</span>
          <Icono n="abajo" s={18} />
        </Boton>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ margin: 0, font: texto(400, 16), color: C.sobreCabSuave }}>{excedido ? 'Te pasaste del presupuesto' : 'Te quedan del presupuesto'}</h1>
          <div style={{ font: texto(700, 44, 1.2), letterSpacing: '-1px', color: pct > 90 ? C.cabAlerta : C.sobreCab }}>{restanteLabel}</div>
        </div>
      </Encabezado>

      <Tarjeta style={{ margin: '-38px 16px 0', padding: '16px 20px', boxShadow: '0 8px 24px rgba(46,54,67,.14)', position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0 10px', font: texto(400, 16), marginBottom: 10 }}>
          <span style={{ fontWeight: 600 }}>Gastado {totalLabel}</span>
          <span style={{ color: C.gris }}>de {presupuestoMonto}</span>
        </div>
        <Barra pct={pct} color={excedido ? C.error : C.acento} />
        <div style={{ font: texto(400, 14), color: C.gris, marginTop: 8 }}>{avanceNota}</div>
      </Tarjeta>

      <Cuerpo>
        {avisoVisible && (
          <div role="status" style={{ flex: 'none', background: C.activo, color: C.sobreActivo, borderRadius: 20, padding: '6px 6px 6px 18px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, font: texto(500, 15, 1.45), padding: '8px 0' }}>{avisoTexto}</div>
            <Boton onClick={onCerrarAviso} etiqueta="Cerrar aviso" style={{ width: 44, height: 44, flex: 'none' }}><Icono n="cerrar" s={20} /></Boton>
          </div>
        )}
        {compraItems.length === 0 ? (
          <Tarjeta style={{ padding: '26px 22px', textAlign: 'center' }}>
            <div style={{ font: texto(600, 19) }}>No queda nada por comprar</div>
            <div style={{ font: texto(400, 16, 1.5), color: C.gris, marginTop: 6 }}>Lo que agregues a la lista aparece acá.</div>
          </Tarjeta>
        ) : (
          <>
            <Tarjeta style={{ padding: '4px 0' }}>
              {compraItems.map((it, i) => (
                <FilaProducto key={it.id} it={it} primera={i === 0} detalle={it.hintCompra}
                  derecha={(
                    <Boton onClick={it.onPrice} etiqueta={(it.hasPrice ? 'Cambiar precio de ' : 'Poner precio a ') + it.name}
                      style={{ minHeight: 48, flex: 'none', font: texto(600, 17), color: it.hasPrice ? C.texto : C.acentoTexto }}>
                      {it.hasPrice ? it.subtotalLabel : 'Poner $'}
                    </Boton>
                  )} />
              ))}
            </Tarjeta>
            <BotonGrande onClick={onCerrarCompra} style={{ flex: 'none' }}>Cerrar compra</BotonGrande>
          </>
        )}
        <YaComprados items={comprados} abierto={verComprados} onToggle={() => setVerComprados(v => !v)} />
      </Cuerpo>
    </>
  );
}
