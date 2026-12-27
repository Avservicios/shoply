// Bocetos de los objetivos a futuro que faltan. Solo existen en la muestra (vite --mode muestra): la app publicada no los incluye.
import { useEffect, useRef, useState } from 'react';
import { Boton, BotonConDato, BotonGrande, C, Chip, Icono, Nota, Seccion, texto } from '../components/ui.jsx';
import { fmt } from '../lib/format.js';

const DIBUJOS = {
  tarjeta: <><rect x="3" y="6" width="18" height="13" rx="2.500" /><path d="M3 10.500h18M7 15h3" /></>,
  web: <><rect x="3" y="4.500" width="18" height="15" rx="2.500" /><path d="M3 9h18M6 6.800h.01M8.500 6.800h.01" /></>,
};
const Dibujo = ({ n, s = 24 }) => (DIBUJOS[n]
  ? <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>{DIBUJOS[n]}</svg>
  : <Icono n={n} s={s} />);

const caja = { border: `1px solid ${C.linea}`, borderRadius: 18, padding: 14 };
const columna = { display: 'flex', flexDirection: 'column', gap: 12 };
const fuerte = { font: texto(600, 16, 1.3), overflowWrap: 'anywhere' };
const chico = { font: texto(400, 14, 1.4), color: C.gris };
const Sub = ({ children }) => <h3 style={{ margin: '4px 0 0', font: texto(600, 17) }}>{children}</h3>;
const Opciones = ({ lista, valor, onElegir, nombre }) => (
  <div role="group" aria-label={nombre} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
    {lista.map(([id, t]) => <Chip key={id} activo={id === valor} aria-pressed={id === valor} onClick={() => onElegir(id)} style={id === valor ? undefined : { background: C.fondo }}>{t}</Chip>)}
  </div>
);
const Renglon = ({ izq, der, detalle, grande }) => (
  <div style={{ display: 'flex', gap: 12, alignItems: 'baseline', font: texto(grande ? 700 : 400, grande ? 19 : 16, 1.4) }}>
    <span style={{ flex: 1, minWidth: 0 }}>{izq}{detalle && <span style={{ ...chico, display: 'block' }}>{detalle}</span>}</span><span style={{ flex: 'none' }}>{der}</span>
  </div>
);
const Hecho = ({ titulo, children }) => (
  <div role="status" className="aparece" style={{ ...caja, background: C.acentoSuave, borderColor: 'transparent' }}>
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', ...fuerte }}><span style={{ color: C.acentoTexto }}><Icono n="ok" s={22} /></span>{titulo}</div>
    <div style={{ font: texto(400, 15, 1.45), marginTop: 4 }}>{children}</div>
  </div>
);

const CARRITO = [['Leche entera 1 Lt', 2, 1950], ['Yerba Playadito 500 Gr', 1, 3900], ['Fideos tirabuzón', 2, 1400]];
function Comprar() {
  const [cant, setCant] = useState(CARRITO.map(x => x[1]));
  const [entrega, setEntrega] = useState('retiro');
  const [medio, setMedio] = useState('qr');
  const [pago, setPago] = useState('');
  const reloj = useRef(0);
  useEffect(() => () => clearTimeout(reloj.current), []);
  const envio = entrega === 'envio' ? 2600 : 0, total = CARRITO.reduce((a, x, i) => a + x[2] * cant[i], 0);
  if (pago === 'listo') return (
    <>
      <Hecho titulo="Compra de ejemplo confirmada">Pedido 0042 en Almacén Don Luis. No se cobró nada: es una muestra.</Hecho>
      <Renglon grande izq="Total" der={fmt(total + envio)} />
      <Renglon izq="Puntos que sumarías" der="+13" />
      <BotonGrande secundario onClick={() => setPago('')}>Volver al carrito</BotonGrande>
    </>
  );
  return (
    <>
      <div style={fuerte}>Almacén Don Luis</div>
      {CARRITO.map(([n, , p], i) => (
        <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ font: texto(500, 16, 1.3) }}>{n}</div><div style={chico}>{fmt(p)} cada uno</div></div>
          <Boton etiqueta={'Menos ' + n} disabled={!cant[i]} onClick={() => setCant(cant.map((c, j) => (j === i ? c - 1 : c)))} style={{ width: 44, height: 44, borderRadius: 22, background: C.fondo }}><Icono n="menos" s={20} /></Boton>
          <span style={{ width: 24, textAlign: 'center', font: texto(600, 17) }}>{cant[i]}</span>
          <Boton etiqueta={'Más ' + n} onClick={() => setCant(cant.map((c, j) => (j === i ? c + 1 : c)))} style={{ width: 44, height: 44, borderRadius: 22, background: C.fondo }}><Icono n="mas" s={20} /></Boton>
        </div>
      ))}
      <Opciones nombre="Entrega" valor={entrega} onElegir={setEntrega} lista={[['retiro', 'Lo retiro'], ['envio', 'Con envío']]} />
      <Sub>¿Cómo pagás?</Sub>
      <Opciones nombre="Medio de pago" valor={medio} onElegir={setMedio} lista={[['qr', 'Billetera o QR'], ['tarjeta', 'Tarjeta guardada'], ['efectivo', 'Efectivo']]} />
      {envio > 0 && <Renglon izq="Envío" der={fmt(envio)} />}
      <Renglon grande izq="Total" der={fmt(total + envio)} />
      <BotonConDato falta={!total ? 'El carrito está vacío' : pago ? 'Procesando…' : ''} onClick={() => { setPago('va'); reloj.current = setTimeout(() => setPago('listo'), 1200); }}>{medio === 'efectivo' ? 'Hacer el pedido' : 'Pagar'} (ejemplo)</BotonConDato>
    </>
  );
}

const PLANES = [['Casas', 'Gratis', 'Lista, precios, puntos y descuentos.'], ['Comercio', '$ 9.900 por mes', 'Panel de ventas, productos y 4 avisos por mes.'], ['Comercio Plus', '$ 24.900 por mes', 'Avisos sin límite, varias sucursales y envíos.']];
function Cobros() {
  const [plan, setPlan] = useState('');
  return (
    <>
      {plan && <Hecho titulo={'Plan ' + plan + ' elegido'}>Acá se abriría la página segura del servicio de cobro. En la muestra no se cobra nada.</Hecho>}
      {PLANES.map(([n, p, d]) => (
        <div key={n} style={caja}>
          <Renglon grande izq={n} der="" /><div style={{ font: texto(600, 16) }}>{p}</div><div style={{ ...chico, margin: '4px 0 10px' }}>{d}</div>
          {n !== 'Casas' && <BotonGrande secundario={plan !== n} onClick={() => setPlan(n)}>Elegir {n}</BotonGrande>}
        </div>
      ))}
      <Nota>Los precios son inventados.</Nota>
    </>
  );
}

const IDEAS = [
  { id: 'comprar', icono: 'carro', titulo: 'Comprar y pagar', Vista: Comprar, falta: 'Cuenta de cobros a nombre de tu negocio (por ejemplo, Mercado Pago), facturación y comercios con productos cargados.' },
  { id: 'cobros', icono: 'web', titulo: 'Planes y cobros', Vista: Cobros, falta: 'Una cuenta de cobros a nombre del negocio, términos y política de privacidad.' },
];

export default function Futuro({ seccion, puntos }) {
  const [id, setId] = useState('');
  const s = seccion('futuro'), idea = IDEAS.find(x => x.id === id), arriba = useRef(null);
  useEffect(() => { if (!s.abierta) setId(''); }, [s.abierta]);
  useEffect(() => { const d = arriba.current && arriba.current.closest('[role=dialog]'); if (d) d.scrollTop = 0; }, [id]);
  return (
    <Seccion {...s} titulo="Lo que viene" resumen={IDEAS.length + ' ideas'}>
      <div ref={arriba} style={columna}>
        {!idea && (
          <>
            <Nota>Bocetos para recorrer. Los comercios, precios y ventas son inventados.</Nota>
            <div>
              {IDEAS.map((x, i) => (
                <button key={x.id} type="button" onClick={() => setId(x.id)} style={{ width: '100%', minHeight: 52, display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left', cursor: 'pointer', color: C.texto, borderTop: i ? `1px solid ${C.linea}` : 0 }}>
                  <span style={{ color: C.acentoTexto, display: 'flex' }}><Dibujo n={x.icono} s={26} /></span>
                  <span style={{ flex: 1, font: texto(600, 16) }}>{x.titulo}</span><span style={{ transform: 'rotate(-90deg)' }}><Icono n="abajo" s={20} /></span>
                </button>
              ))}
            </div>
          </>
        )}
        {idea && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Boton onClick={() => setId('')} etiqueta="Volver a las ideas" style={{ width: 44, height: 44, borderRadius: 22, background: C.fondo, flex: 'none' }}><span style={{ transform: 'rotate(90deg)', display: 'flex' }}><Icono n="abajo" s={22} /></span></Boton>
              <h3 style={{ margin: 0, flex: 1, font: texto(700, 19, 1.25) }}>{idea.titulo}</h3><span style={{ ...chico, flex: 'none' }}>Muestra</span>
            </div>
            <idea.Vista puntos={puntos} />
            <div style={{ borderTop: `1px solid ${C.linea}`, paddingTop: 10 }}><div style={{ font: texto(600, 15) }}>Qué falta para que funcione</div><Nota>{idea.falta}</Nota></div>
          </>
        )}
      </div>
    </Seccion>
  );
}
