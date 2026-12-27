import ComprandoGondola from './ComprandoGondola.jsx';
import { useApariencia } from '../../lib/tema.js';
import { Aviso, Barra, Boton, BotonGrande, C, Cuerpo, Encabezado, FilaProducto, Icono, ListaProductos, Monto, Pie, Tarjeta, alto, texto } from '../ui.jsx';
import { tr } from '../../lib/idioma.js';

export default function ComprandoScreen(props) {
  return useApariencia().tema === 'gondola' ? <ComprandoGondola {...props} /> : <ComprandoShoply {...props} />;
}

function ComprandoShoply({
  comercioActual, sinComercio, onOpenStoreSheet, excedido, restanteLabel, pct, totalLabel, presupuestoMonto,
  avisoVisible, avisoTexto, onCerrarAviso, compraItems, onCerrarCompra,
}) {
  return (
    <>
      <Encabezado style={{ paddingBottom: 34, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <Boton onClick={onOpenStoreSheet} etiqueta={sinComercio ? tr('Elegir comercio') : tr('Comprando en {0}', comercioActual)} style={{ minHeight: 46, minWidth: 0, padding: '0 12px', borderRadius: 23, background: C.cabBoton, color: C.sobreCabBoton, gap: 6, font: texto(600, 16) }}>
          <Icono n="pin" s={20} />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sinComercio ? tr('Elegir comercio') : comercioActual}</span>
          <Icono n="abajo" s={18} />
        </Boton>
        <div style={{ textAlign: 'right', flex: 'none' }}>
          <h1 style={{ margin: 0, font: texto(400, 14, 1.3), color: C.sobreCabSuave }}>{excedido ? tr('Te pasaste') : tr('Te quedan')}</h1>
          <div style={{ font: texto(700, 34, 1.15), fontSize: 'clamp(24px, min(8.6vw, 6.5dvh), 36px)', letterSpacing: '-1px', color: pct > 90 ? C.cabAlerta : C.sobreCab }}><Monto>{restanteLabel}</Monto></div>
        </div>
      </Encabezado>

      <Tarjeta className="resumen" style={{ margin: '-24px 16px 0', padding: '10px 18px 14px', boxShadow: '0 6px 18px rgba(20,25,32,.14)', position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0 10px', font: texto(600, 16), marginBottom: 6 }}>
          <span>{tr('Gastado ')}<Monto>{totalLabel}</Monto></span>
          <span style={{ color: C.gris, fontWeight: 400 }}>{tr('de {0}', presupuestoMonto)}</span>
        </div>
        <Barra pct={pct} color={excedido ? C.error : C.acento} alto={10} />
      </Tarjeta>

      <Cuerpo conPie={compraItems.length > 0}>
        {avisoVisible && <Aviso texto={avisoTexto} onCerrar={onCerrarAviso} />}
        {compraItems.length === 0 ? (
          <Tarjeta style={{ padding: `${alto(18, 3, 26)} 22px`, textAlign: 'center' }}>
            <div style={{ font: texto(600, 19) }}>{tr('No queda nada por comprar')}</div>
            <div style={{ font: texto(400, 16, 1.5), color: C.gris, marginTop: 6 }}>{tr('Lo que agregues a la lista aparece acá.')}</div>
          </Tarjeta>
        ) : (
          <ListaProductos>
            {compraItems.map((it, i) => (
              <FilaProducto key={it.id} it={it} primera={i === 0} detalle={it.hintCompra}
                derecha={(
                  <Boton onClick={it.onPrice} etiqueta={(it.hasPrice ? tr('Cambiar precio de ') : tr('Poner precio a ')) + it.name}
                    style={{ minHeight: 48, flex: 'none', font: texto(600, 17), color: it.hasPrice ? C.texto : C.acentoTexto }}>
                    {it.hasPrice ? it.subtotalLabel : tr('Poner $')}
                  </Boton>
                )} />
            ))}
          </ListaProductos>
        )}
      </Cuerpo>
      {compraItems.length > 0 && <Pie><BotonGrande onClick={onCerrarCompra}>{tr('Cerrar compra')}</BotonGrande></Pie>}
    </>
  );
}
