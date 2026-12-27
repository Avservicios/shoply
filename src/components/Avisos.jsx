// Prender o apagar los avisos de pedidos en este celular.
import { Boton, BotonGrande, C, Icono, Nota, texto } from './ui.jsx';
import { enlace, useEnvio } from './formulario.jsx';
import { tr } from '../lib/idioma.js';

export function Avisos({ avisos, para }) {
  const envio = useEnvio();
  const { estado } = avisos;
  if (!estado || estado === 'no') return null;
  if (estado === 'iphone' || estado === 'bloqueado') {
    return <Nota style={{ lineHeight: 1.4 }}>{estado === 'iphone' ? tr('Para recibir avisos en el iPhone, abrí Shoply en Safari, tocá Compartir y elegí "Agregar a inicio".') : tr('Los avisos están bloqueados en este celular. Permitilos en los ajustes del navegador para Shoply.')}</Nota>;
  }
  if (estado === 'prendido') {
    return (
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44 }}>
          <span style={{ color: C.acentoTexto }}><Icono n="campana" s={22} /></span>
          <span role="status" style={{ flex: 1, minWidth: 0, font: texto(500, 15, 1.35) }}>{tr('Te avisamos en este celular')}</span>
          <Boton disabled={envio.enviando} onClick={() => envio.hacer(avisos.apagar)} etiqueta={tr('Apagar los avisos')} style={enlace}>{tr('Apagar')}</Boton>
        </div>
        {envio.aviso}
      </div>
    );
  }
  return (
    <div>
      <BotonGrande secundario disabled={envio.enviando} onClick={() => envio.hacer(avisos.prender)}><Icono n="campana" s={22} />{envio.enviando ? tr('Prendiendo…') : tr('Avisarme en este celular')}</BotonGrande>
      <Nota style={{ fontSize: 14, lineHeight: 1.4, marginTop: 6 }}>{para === 'comercio' ? tr('Cuando entre un pedido, aunque Shoply esté cerrada.') : tr('Cuando el pedido cambie, aunque Shoply esté cerrada.')}</Nota>
      {envio.aviso}
    </div>
  );
}
