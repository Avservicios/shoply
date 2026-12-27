import React, { Suspense, lazy } from 'react';
import * as db from './db.js';
import { buscarEnInternet } from './lib/catalogos.js';
import BuscarSheet from './components/sheets/BuscarSheet.jsx';
import { sugerirCategoria } from './lib/categorias.js';
import { fmt, ini, qtyLabel, storeName, priceIn, mesActual, hoyISO, fechaCorta, distancia, haceCuanto, esHoy, cantidad, otraCantidad } from './lib/format.js';
import AuthScreen from './components/AuthScreen.jsx';
import NuevaPasswordScreen from './components/NuevaPasswordScreen.jsx';
import TabBar from './components/TabBar.jsx';
import OfflineBanner from './components/OfflineBanner.jsx';
import ListaScreen from './components/screens/ListaScreen.jsx';
import ComprandoScreen from './components/screens/ComprandoScreen.jsx';
import GastoScreen from './components/screens/GastoScreen.jsx';
import AjustesScreen from './components/screens/AjustesScreen.jsx';
import { Descuentos } from './components/Descuentos.jsx';
import { Zona } from './components/Zona.jsx';
import { AvisoOfertas, ListaOfertas } from './components/Ofertas.jsx';
import { AvisoEnvios, Envios } from './components/Envios.jsx';
import { apagarAvisos, escucharAvisos, estadoAvisos, prenderAvisos, renovarAvisos } from './lib/avisos.js';
import { enCurso, entregaGuardada, guardarEntrega, paraContar } from './lib/envios.js';
import { MiComercio, PedidosComercios } from './components/screens/MiComercio.jsx';
import StoreSheet from './components/sheets/StoreSheet.jsx';
import PriceSheet from './components/sheets/PriceSheet.jsx';
import CompareSheet from './components/sheets/CompareSheet.jsx';
import AddItemSheet from './components/sheets/AddItemSheet.jsx';
import ScanSheet from './components/sheets/ScanSheet.jsx';
import UbicarSheet from './components/sheets/UbicarSheet.jsx';
import ConvieneSheet from './components/sheets/ConvieneSheet.jsx';
import ResenaSheet from './components/sheets/ResenaSheet.jsx';
import CierreSheet from './components/sheets/CierreSheet.jsx';
import { flushSync } from 'react-dom';
import { escucharNavegacion } from './lib/navegar.js';
import { animar, vibrar } from './lib/animar.js';
import { Boton, C, Hoja, Seccion, texto } from './components/ui.jsx';
import MapaSheet from './components/sheets/MapaSheet.jsx';
import { metros, plano } from './lib/locales.js';
import { RADIOS, comparar, juntarLugares, preciosDeSupermercados } from './lib/conviene.js';
import ConfirmDialog from './components/sheets/ConfirmDialog.jsx';
import { aCifras, aMonto, alCambiarIdioma, miles, montosRapidos, nombreCat, nombreMoneda, monedaActual, pasoPresupuesto, ponerMoneda, presupuestoInicial, region, tr, unidad } from './lib/idioma.js';

const INVITE_KEY = 'compras-casa-invitacion-v1';
const DIAS_COMPRADOS = 30;
const DESHACER_MS = 6000;
// Los bocetos de lo que viene van solo en la muestra (npm run muestra); acá quedan afuera al compilar.
const Futuro = import.meta.env.MODE === 'muestra' ? lazy(() => import('./muestra/Futuro.jsx')) : null;
const PALETTE = ['#f8a5c2', '#b39ddb', '#4dd0e1', '#ffb74d', '#81c784', '#90a4ae', '#ff8a80'];

const TAB_DEFS = [['lista', 'Lista'], ['comprando', 'Comprando'], ['gasto', 'Gasto'], ['ajustes', 'Ajustes']];

// Supabase contesta en inglés: los errores comunes se dicen en el idioma de la persona.
const DE_CUENTA = {
  invalid_credentials: 'El email o la contraseña no coinciden.', email_not_confirmed: 'Falta confirmar la cuenta: abrí el mail que te mandamos.',
  user_already_exists: 'Ya hay una cuenta con ese email. Entrá con "Ya tengo cuenta".', weak_password: 'La contraseña tiene que tener al menos 6 caracteres.',
  same_password: 'Elegí una contraseña distinta de la anterior.', email_address_invalid: 'Revisá el email: no parece válido.', validation_failed: 'Revisá el email: no parece válido.',
  over_email_send_rate_limit: 'Ya mandamos varios mails. Esperá un rato y probá de nuevo.', over_request_rate_limit: 'Ya mandamos varios mails. Esperá un rato y probá de nuevo.',
  P0001: 'Esa invitación venció o ya se usó. Pedí otra.',
};
const errorDeCuenta = (e, respaldo) => tr(DE_CUENTA[e.code] || (/fetch|network|load failed/i.test(e.message || '') ? 'No hay conexión. Probá de nuevo cuando vuelva.' : respaldo));

const SIN_PRECIOS = { estado: '', filas: [] };
const INICIO_MS = 1500; // lo que tarda el logo en volverse casa
const RADIO_KEY = 'shoply-distancia-v1';
const radioGuardado = () => { try { const n = Number(localStorage.getItem(RADIO_KEY)); return RADIOS.includes(n) ? n : 3; } catch (e) { return 3; } };
// Los puntos quedan guardados para poder mostrar un código en la caja aunque no haya señal.
const PUNTOS_KEY = 'shoply-puntos-v1';
const puntosGuardado = () => { try { return JSON.parse(localStorage.getItem(PUNTOS_KEY)); } catch (e) { return null; } };
// Ofertas y descuentos: qué eligió este teléfono. { modo, km, zona: {lat,lng} redondeada, enLista, vistas: [ids] }
const OFERTAS_KEY = 'shoply-ofertas-v1';
const OFERTAS_NUEVO = { modo: 'comercios', km: 5, zona: null, enLista: true, vistas: [] };
const ofertasGuardado = () => { try { return { ...OFERTAS_NUEVO, ...JSON.parse(localStorage.getItem(OFERTAS_KEY)) }; } catch (e) { return OFERTAS_NUEVO; } };
// "Agregar insumo" siempre abre vacío: lo que se escribió y no se agregó se descarta.
const INSUMO_NUEVO = {
  addName: '', addQty: 1, addUnit: 'u', addCode: '', addOferta: null, addMarca: '',
  addEstado: '', addFuente: '', // de lo escaneado: buscando, hallado o nuevo
  addAuto: '', // el nombre que trajo un escaneo: otro escaneo lo reemplaza. Lo escrito o elegido por la persona no se pisa
  addCatElegida: false, cerca: SIN_PRECIOS, precioAca: '', precioGuardado: '', precioCambio: false,
};
const CERRAR_HOJAS = { priceId: null, compareId: null, addOpen: false, storeSheet: false, conviene: null, resumen: null, mapa: false, busca: null, resena: null, verOfertas: false, verEnvios: false };
const VISTO_KEY = 'shoply-pedido-visto-v1'; // el último pedido terminado que ya se miró

export default class App extends React.Component {
  constructor(p) {
    super(p);
    this.db = db;
    const inviteParam = new URLSearchParams(window.location.search).get('invite');
    // se guarda porque al confirmar el mail la app se reabre sin el ?invite= en la dirección
    try {
      if (inviteParam) localStorage.setItem(INVITE_KEY, inviteParam);
      this.inviteCode = localStorage.getItem(INVITE_KEY);
    } catch (e) { this.inviteCode = inviteParam || null; }
    if (inviteParam) window.history.replaceState(null, '', window.location.pathname);
    this.state = {
      fase: 'cargando', inicio: true, email: '', pass: '', casa: '', authError: '', modoAlta: false,
      hogarId: null, sinRed: false, pendientes: 0,
      tab: 'lista', cats: [], stores: [], items: [], store: null, nextId: 9, sessions: [], aviso: null,
      budget: null, newCat: '', newStore: '',
      priceId: null, draft: '', compareId: null,
      addOpen: false, addCat: 'fr', ...INSUMO_NUEVO, busca: null, scan: false,
      storeSheet: false, storeDraft: '',
      mapa: false,
      budgetText: null,
      recuperarAbierto: false, recuperarEnviado: false, recuperarEmail: '',
      nuevaPass1: '', nuevaPass2: '',
      invitando: false, inviteMsg: '',
      miembros: null, miembrosError: '',
      confirmar: null, ajuste: null, storesError: '',
      quitado: null, // { it, lugar }: se puede deshacer unos segundos
      resumen: null, // lo que se muestra al cerrar una compra
      comparte: null, comparteError: '', ubicarId: null,
      puntos: null, puntajes: null, // null: falta correr supabase/resenas_puntos.sql
      negocio: null, // panel para comercios. null: falta correr supabase/panel_comercios.sql
      descuentos: null, descuentosError: false,
      avisos: null, // del celular: no, iphone, bloqueado, apagado o prendido
      desdeAviso: 0, // cuándo se tocó el aviso de un pedido nuevo
      envios: null, pedidos: null, enviosError: false, verEnvios: false, entrega: entregaGuardada(), pedidosLocal: [],
      ofertas: null, ofertasError: false, verOfertas: false, ofertasPref: ofertasGuardado(),
      resena: null, // { id, nombre, inicial, estado, puede, publica, resenas }
      conviene: null, // { estado, lugares, items, conGps }
      radio: radioGuardado(),
    };
  }

  // React.StrictMode monta → desmonta → vuelve a montar este componente una vez en
  // desarrollo, para detectar justamente este tipo de efecto secundario mal protegido
  // (abrir un canal de Realtime sin poder cancelarlo a mitad de camino). _mounted corta
  // la cadena de awaits del primer montaje (el que StrictMode descarta) antes de que
  // llegue a crear nada, para no terminar con dos canales para el mismo hogar.
  async componentDidMount() {
    this._mounted = true;
    this.alAbrir = new URLSearchParams(window.location.search).get('abrir');
    if (this.alAbrir) window.history.replaceState(window.history.state, '', window.location.pathname);
    try { this.pedidoVisto = localStorage.getItem(VISTO_KEY); } catch (e) {}
    this.mostrarInicio();
    this.nivelHistorial = (window.history.state && window.history.state.shoply) || 0;
    this.volviendo = false;
    window.addEventListener('popstate', this.alVolver);
    document.addEventListener('visibilitychange', this.alOcultar);
    this.dejarDeEscuchar = escucharNavegacion({
      libre: () => this.state.fase === 'ok' && !this.state.inicio && this.capas({ ...this.state, tab: 'lista', ajuste: null }).length === 0,
      vecina: lado => {
        if (this.state.ajuste) return lado < 0 ? 'volver' : null; // adentro de un ajuste, a la derecha vuelve
        const t = TAB_DEFS[TAB_DEFS.findIndex(x => x[0] === this.state.tab) + lado];
        return t ? t[0] : null;
      },
      ir: (destino, lado) => {
        this.entrada = lado * window.innerWidth * 0.4;
        flushSync(() => this.setState(destino === 'volver' ? { ajuste: null } : { tab: destino }));
        this.entrada = 0;
      },
    });
    this.sincronizarHistorial();
    this.dejarIdioma = alCambiarIdioma(() => { this.forceUpdate(); if (this.state.fase === 'ok') renovarAvisos(this.db).catch(e => console.warn('[avisos]', e.message)); });
    this.dejarAvisos = escucharAvisos(abrir => { this.mirarPedidos(true); this.abrirDesdeAviso(abrir); });
    this.desuscribirAuth = await this.db.alCambiarAuth(event => {
      if (event === 'PASSWORD_RECOVERY') this.setState({ fase: 'nuevaPassword', authError: '' });
    });
    if (!this._mounted) return;
    const cache = this.db.cache();
    if (cache) ponerMoneda(cache.moneda);
    if (cache) this.setState(Object.assign({}, cache, { store: cache.stores[0] ? cache.stores[0].id : null }));
    const ses = await this.db.sesion();
    if (!this._mounted) return;
    if (this.state.fase === 'nuevaPassword') return; // el link de recuperación ya tomó el control
    if (!ses) { this.setState({ fase: 'login' }); return; }
    try {
      if (!navigator.onLine && cache && cache.hogarId && !this.inviteCode) throw new TypeError('network: sin señal'); // sin esperar los reintentos
      await this.arrancar();
    } catch (e) {
      if (!this._mounted) return;
      console.warn('[arrancar]', e.message);
      // sin señal se abre igual, con lo último que se vio; al volver la señal se pone al día
      if (cache && cache.hogarId && !this.inviteCode && (!navigator.onLine || /fetch|network|load failed/i.test(e.message || ''))) {
        this.setState({ fase: 'ok', sinRed: true, puntos: puntosGuardado() });
        const volver = () => this.conectar(cache.hogarId).then(() => {
          window.removeEventListener('online', volver);
          this.escucharRed();
          this.setState({ sinRed: false });
        }, err => console.warn('[reconectar]', err.message));
        this.onRed = volver;
        window.addEventListener('online', volver);
        return;
      }
      this.setState({ fase: 'login', authError: errorDeCuenta(e, 'No pudimos cargar la casa') });
      return;
    }
    if (!this._mounted) return;
    this.escucharRed();
  }

  escucharRed() {
    window.addEventListener('online', this.onRed = () => this.setState({ sinRed: false }, () => this.sincronizar()));
    window.addEventListener('offline', () => this.setState({ sinRed: true }));
  }

  componentWillUnmount() {
    this._mounted = false;
    this.dejarDeEscuchar();
    window.removeEventListener('popstate', this.alVolver);
    document.removeEventListener('visibilitychange', this.alOcultar);
    clearTimeout(this.relojQuitado);
    clearTimeout(this.relojInicio);
    clearInterval(this.relojPedidos);
    if (this.desuscribir) this.desuscribir();
    if (this.desuscribirAuth) this.desuscribirAuth();
    if (this.dejarIdioma) this.dejarIdioma();
    if (this.dejarAvisos) this.dejarAvisos();
    if (this.onRed) window.removeEventListener('online', this.onRed);
  }

  // ── Botón "atrás" del teléfono ──
  // Cada cosa abierta encima de la Lista (otra pestaña, una ventana, el lector) suma una entrada al
  // historial: atrás cierra la última y, ya en la Lista, sale de la app.
  capas(s) {
    if (s.fase === 'login') return s.recuperarAbierto ? [{ recuperarAbierto: false, recuperarEnviado: false, authError: '' }] : [];
    if (s.fase === 'cargando' || s.fase === 'nuevaPassword') return [];
    return [
      s.tab !== 'lista' && { tab: 'lista' },
      s.ajuste && { ajuste: null },
      (s.priceId || s.compareId || s.addOpen || s.storeSheet || s.conviene || s.resumen || s.mapa || s.resena || s.verOfertas || s.verEnvios) && CERRAR_HOJAS,
      s.scan && { scan: false },
      s.busca && { busca: null },
      s.ubicarId && { ubicarId: null },
      s.confirmar && { confirmar: null },
    ].filter(Boolean);
  }

  sincronizarHistorial() {
    if (this.volviendo) return; // history.go es asíncrono: se retoma al llegar su popstate
    const nivel = this.capas(this.state).length;
    while (this.nivelHistorial < nivel) window.history.pushState({ shoply: ++this.nivelHistorial }, '');
    if (this.nivelHistorial > nivel) {
      this.volviendo = true;
      window.history.go(nivel - this.nivelHistorial);
    }
  }

  alVolver = e => {
    this.nivelHistorial = (e.state && e.state.shoply) || 0;
    if (this.volviendo) { this.volviendo = false; this.sincronizarHistorial(); return; }
    const sobran = this.capas(this.state).slice(this.nivelHistorial);
    if (sobran.length) this.setState(Object.assign({}, ...sobran));
    else this.sincronizarHistorial();
  };

  componentDidUpdate(_, antes) {
    this.cerrarInicio();
    this.sincronizarHistorial();
    if ((antes.verEnvios && !this.state.verEnvios) || (antes.ajuste === 'envios' && this.state.ajuste !== 'envios')) {
      const p = (this.state.pedidos || [])[0];
      if (p && !enCurso(p)) { this.pedidoVisto = p.id; try { localStorage.setItem(VISTO_KEY, p.id); } catch (e) {} this.forceUpdate(); }
    }
    if ((antes.verOfertas && !this.state.verOfertas) || (antes.ajuste === 'ofertas' && this.state.ajuste !== 'ofertas')) this.deOfertas.cerrar();
    if (antes.tab !== this.state.tab && antes.fase === 'ok' && !this.state.ajuste) this.entrarPantalla(antes.tab);
    else if (this.entrada && antes.ajuste !== this.state.ajuste) this.entrarPantalla(antes.tab);
  }

  // La pantalla nueva entra desde el lado del ícono que se tocó, o siguiendo al dedo si se deslizó.
  entrarPantalla(desde) {
    const lugar = id => TAB_DEFS.findIndex(t => t[0] === id);
    const dx = this.entrada || (lugar(this.state.tab) > lugar(desde) ? 24 : -24);
    document.querySelectorAll('.app-shell > :is(.cuerpo, .resumen, .pie)').forEach(el =>
      animar(el, [{ opacity: 0, transform: `translateX(${dx}px)` }, { opacity: 1, transform: 'none' }], 260));
    document.querySelectorAll('.app-shell > .cab > *').forEach(el => animar(el, [{ opacity: 0 }, { opacity: 1 }], 260));
  }

  olvidarInvitacion() {
    this.inviteCode = null;
    try { localStorage.removeItem(INVITE_KEY); } catch (e) {}
  }

  // La carga queda a la vista un mínimo, mientras los datos se traen por detrás: no se suma a lo que tarde la red.
  mostrarInicio() {
    clearTimeout(this.relojInicio);
    this.minimoCumplido = this.cerrandoInicio = false;
    this.setState({ inicio: true });
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.relojInicio = setTimeout(() => { this.minimoCumplido = true; this.cerrarInicio(); }, quieto ? 0 : INICIO_MS);
  }

  cerrarInicio() {
    if (!this.state.inicio || !this.minimoCumplido || this.cerrandoInicio || this.state.fase === 'cargando') return;
    this.cerrandoInicio = true;
    const abrir = () => { if (this._mounted) flushSync(() => this.setState({ inicio: false })); };
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (quieto || document.hidden || !document.startViewTransition) { setTimeout(abrir); return; }
    const t = document.startViewTransition(abrir);
    [t.ready, t.finished].forEach(p => p.catch(() => {})); // si el navegador la saltea, la app se abre igual
  }

  async arrancar() {
    if (!this.state.inicio) this.mostrarInicio();
    this.setState({ fase: 'cargando' });
    let hogarId;
    if (this.inviteCode) {
      try {
        hogarId = await this.db.aceptarInvitacion(this.inviteCode);
      } catch (e) {
        if (e.code === 'P0001') this.olvidarInvitacion(); // vencida o usada: no reintentar siempre
        throw e;
      }
      this.olvidarInvitacion();
    } else {
      hogarId = await this.db.asegurarHogar(this.state.casa || tr('Mi casa'));
    }
    await this.conectar(hogarId);
    if (!this._mounted) return;
    this.setState({ fase: 'ok', sinRed: !navigator.onLine });
  }

  // Trae los datos de la casa y queda escuchando los cambios.
  async conectar(hogarId) {
    await this.refrescar(hogarId);
    if (!this._mounted) return;
    this.cargarPuntos();
    this.cargarNegocio().catch(e => console.warn('[negocio]', e.message));
    this.cargarOfertas(hogarId);
    this.cargarEnvios(hogarId);
    this.verAvisos();
    renovarAvisos(this.db).catch(e => console.warn('[avisos]', e.message));
    this.abrirDesdeAviso(this.alAbrir);
    this.alAbrir = null;
    clearInterval(this.relojPedidos);
    this.relojPedidos = setInterval(() => this.mirarPedidos(), this.db.ritmoPedidos || 30000);
    this.desuscribir = await this.db.escuchar(hogarId, () => this.refrescar(hogarId));
    if (!this._mounted) { this.desuscribir(); return; }
    await this.sincronizar();
  }

  async refrescar(hogarId) {
    let e;
    try { e = await this.db.cargar(hogarId || this.state.hogarId); } catch (err) {
      if (!this.state.hogarId) throw err;
      console.error('[refrescar]', err); // sin señal: queda lo que ya está en pantalla
      return;
    }
    ponerMoneda(e.moneda);
    // termina recién cuando la pantalla tiene los datos: quien espera a refrescar() lee this.state
    await new Promise(listo => this.setState(st => ({
      hogarId: e.hogarId, cats: e.cats, stores: e.stores, items: e.items.filter(i => !this.ocultos.has(i.id)), sessions: e.sessions, comparte: e.comparte,
      budget: st.budget == null ? e.presupuesto : st.budget,
      store: st.store && e.stores.some(x => x.id === st.store) ? st.store : (e.stores[0] ? e.stores[0].id : null),
      addCat: st.addCat && e.cats.some(c => c.id === st.addCat) ? st.addCat : (e.cats[0] ? e.cats[0].id : null),
      fase: 'ok',
    }), listo));
  }

  // Los importes no se convierten: cambia cómo se escriben. El presupuesto pasa al de esa moneda solo si nunca se tocó.
  cambiarMoneda(moneda) {
    const deFabrica = this.budget() === presupuestoInicial(), hay = this.state.sessions.length || this.state.items.some(i => i.unitPrice != null || Object.keys(i.prices || {}).length);
    const cambiar = async () => {
      ponerMoneda(moneda);
      const monto = deFabrica ? presupuestoInicial() : Math.round(this.budget());
      this.setState({ budget: monto, budgetText: null });
      await this.guardar('setMoneda', { moneda, monto });
    };
    if (!hay) { cambiar(); return; }
    this.abrirConfirmacion(tr('¿Usar {0} en la casa? Cambia para todos. Los precios y compras ya cargados quedan con el mismo número: no se convierten.', nombreMoneda(moneda)) + (this.state.comparte ? tr(' Los que compartió la casa se borran.') : ''), cambiar, { textoConfirmar: tr('Cambiar'), textoCancelar: tr('Cancelar') });
  }

  async guardar(nombre, params) {
    const r = await this.db.op(nombre, Object.assign({ hogarId: this.state.hogarId }, params));
    this.setState({ pendientes: this.db.pendientes(), sinRed: !navigator.onLine });
    return r;
  }

  async sincronizar() {
    const n = await this.db.sincronizar();
    this.setState({ pendientes: this.db.pendientes() });
    if (n > 0 && this.state.hogarId) await this.refrescar(this.state.hogarId);
  }

  async cargarPuntos() {
    const hogarId = this.state.hogarId, sin = e => { console.warn('[puntos]', e.message); return null; };
    const [puntos, puntajes] = await Promise.all([this.db.misPuntos().catch(sin), this.db.puntajes(hogarId).catch(sin)]);
    if (puntos) try { localStorage.setItem(PUNTOS_KEY, JSON.stringify(puntos)); } catch (e) {}
    if (this._mounted) this.setState(st => ({ puntos: puntos || st.puntos || puntosGuardado(), puntajes: puntajes || st.puntajes }));
    return puntos;
  }

  async cargarNegocio() {
    const negocio = await this.db.miComercio();
    if (this._mounted) this.setState({ negocio });
    await this.cargarPedidosLocal(negocio); // el estado todavía no lo tiene
  }

  // ── Envíos a domicilio ──
  async cargarPedidosLocal(negocio = this.state.negocio) {
    const c = negocio && negocio.comercio;
    if (!c || c.estado !== 'aprobado' || !c.envio) { if (this.state.pedidosLocal.length) this.setState({ pedidosLocal: [] }); return; }
    const pedidosLocal = await this.db.pedidosLocal() || [];
    const antes = this.state.pedidosLocal.map(p => p.id);
    if (pedidosLocal.some(p => p.estado === 'nuevo' && !antes.includes(p.id)) && navigator.vibrate) navigator.vibrate(200);
    if (this._mounted) this.setState({ pedidosLocal });
  }

  async cargarEnvios(hogarId = this.state.hogarId) {
    try {
      const [envios, pedidos] = await Promise.all([this.db.enviosCerca(hogarId, this.state.entrega), this.db.pedidosCasa(hogarId)]);
      if (!this._mounted) return;
      this.recibirPedidos(pedidos || []);
      this.setState({ envios: envios || [], enviosError: false });
    } catch (e) {
      console.warn('[envios]', e.message);
      if (this._mounted) this.setState({ enviosError: true });
    }
  }

  // Al entregarse, la base ya tachó lo pedido y lo sumó al gasto: falta traerlo a la pantalla.
  recibirPedidos(pedidos) {
    const esperaba = (this.state.pedidos || []).filter(enCurso).map(p => p.id);
    this.setState({ pedidos });
    if (pedidos.some(p => p.estado === 'entregado' && esperaba.includes(p.id))) { this.refrescar(); this.cargarPuntos(); }
  }

  // Los pedidos cambian del otro lado: con la app a la vista se vuelven a mirar cada medio minuto, solo si hay algo que esperar.
  mirarPedidos = (todo = false) => {
    if ((document.hidden && !todo) || !navigator.onLine || this.state.fase !== 'ok') return;
    const s = this.state, mal = e => console.warn('[pedidos]', e.message);
    if (todo || s.pedidosLocal.some(enCurso) || (s.negocio && s.negocio.comercio && s.negocio.comercio.envio && s.negocio.comercio.envio.activo)) this.cargarPedidosLocal().catch(mal);
    if (todo || (s.pedidos || []).some(enCurso)) this.db.pedidosCasa(s.hogarId).then(pedidos => { if (this._mounted) this.recibirPedidos(pedidos || []); }, mal);
  };

  verAvisos = async () => {
    const avisos = await estadoAvisos().catch(() => 'no');
    if (this._mounted) this.setState({ avisos });
  };

  deAvisos = {
    prender: async () => { try { await prenderAvisos(this.db); } finally { await this.verAvisos(); } },
    apagar: async () => { try { await apagarAvisos(this.db); } finally { await this.verAvisos(); } },
  };

  // Se llegó tocando un aviso: 'comercio' o 'envios'.
  abrirDesdeAviso(abrir) {
    if (this.state.fase === 'login') return;
    if (abrir === 'comercio') this.setState({ ...CERRAR_HOJAS, scan: false, ubicarId: null, tab: 'ajustes', ajuste: 'micomercio', desdeAviso: Date.now() });
    if (abrir === 'envios') this.setState({ ...CERRAR_HOJAS, scan: false, ubicarId: null, ajuste: null, tab: 'lista', verEnvios: true });
  }

  deEnvios = (() => {
    const y = f => async (...a) => { try { await f(...a); } finally { await this.cargarEnvios(); } };
    return {
      abrir: () => this.cargarEnvios(), ubicar: () => this.db.ubicacion(false, true),
      entregar: async d => {
        const envios = await this.db.enviosCerca(this.state.hogarId, d) || [];
        guardarEntrega(d);
        this.setState({ entrega: d, envios });
      },
      cotizar: (local, items) => this.db.cotizarEnvio(this.state.hogarId, local, items),
      pedir: y((local, items, nota) => this.db.pedirEnvio(this.state.hogarId, local, items, this.state.entrega, nota)),
      cancelar: y(id => this.db.cancelarEnvio(id)),
      noLlego: y(async id => { await this.db.noLlegoEnvio(id); await this.refrescar(); this.cargarPuntos(); }),
      confirmar: (...a) => this.abrirConfirmacion(...a),
    };
  })();

  async cargarOfertas(hogarId = this.state.hogarId) {
    try {
      const ofertas = await this.db.ofertasCerca(hogarId, this.state.ofertasPref.zona, this.state.ofertasPref.km) || [];
      if (this._mounted) this.setState({ ofertas, ofertasError: false });
    } catch (e) {
      console.warn('[ofertas]', e.message);
      if (this._mounted) this.setState({ ofertasError: true });
    }
  }

  async cargarDescuentos() {
    try {
      const descuentos = await this.db.descuentosCerca(this.state.hogarId, this.state.ofertasPref.zona, this.state.ofertasPref.km) || [];
      if (this._mounted) this.setState({ descuentos, descuentosError: false });
    } catch (e) {
      console.warn('[descuentos]', e.message);
      if (this._mounted) this.setState({ descuentosError: true });
    }
  }

  deDescuentos = (() => {
    const todo = () => Promise.all([this.cargarPuntos(), this.cargarDescuentos()]);
    // si falló porque algo cambió (se agotó, se quitó), se muestra lo que hay ahora
    const y = f => async (...a) => { try { await f(...a); } finally { await todo(); } };
    return {
      abrir: todo, reintentar: () => this.cargarDescuentos(),
      canjear: y(id => this.db.canjear(this.state.hogarId, id)), devolver: y(id => this.db.devolverCanje(id)),
      confirmar: (...a) => this.abrirConfirmacion(...a),
    };
  })();

  cambiarOfertas(cambio) {
    const ofertasPref = { ...this.state.ofertasPref, ...cambio };
    try { localStorage.setItem(OFERTAS_KEY, JSON.stringify(ofertasPref)); } catch (e) {}
    this.setState({ ofertasPref });
  }

  deOfertas = {
    abrir: () => this.cargarOfertas(),
    // al cerrar quedan como vistas: dejan de anunciarse arriba de la Lista
    cerrar: () => { if (this.state.ofertas) this.cambiarOfertas({ vistas: [...new Set(this.state.ofertas.map(o => o.id).concat(this.state.ofertasPref.vistas))].slice(0, 200) }); },
    // modo: comercios, gps o mapa (con pos). Solo se guarda, redondeada, en este teléfono.
    zona: async ({ modo, km, pos }) => {
      const p = modo === 'gps' ? await this.db.ubicacion() : modo === 'mapa' ? pos : null;
      const zona = p && { lat: Math.round(p.lat * 1000) / 1000, lng: Math.round(p.lng * 1000) / 1000 };
      const [ofertas, descuentos] = await Promise.all([this.db.ofertasCerca(this.state.hogarId, zona, km), this.db.descuentosCerca(this.state.hogarId, zona, km)]);
      this.cambiarOfertas({ modo, km, zona });
      this.setState({ ofertas: ofertas || [], descuentos: descuentos || [], ofertasError: false, descuentosError: false });
    },
    denunciar: id => this.db.denunciarOferta(id),
    enLista: enLista => this.cambiarOfertas({ enLista }),
  };

  // Lo que puede hacer el panel. Después de cada cambio se vuelve a leer lo que quedó guardado.
  delNegocio = (() => {
    const y = f => async (...a) => { await f(...a); await this.cargarNegocio(); };
    return {
      ubicar: async () => { const pos = await this.db.ubicacion(true); return { pos, locales: await this.db.localesParaPedir(pos) || [] }; },
      pedir: y((...a) => this.db.pedirComercio(...a)), dejar: y(() => this.db.dejarComercio()),
      guardarFicha: y(f => this.db.guardarFicha(f)),
      guardarPrecio: y(p => this.db.guardarPrecioLocal(p)), borrarPrecio: y(id => this.db.borrarPrecioLocal(id)), confirmarPrecios: y(() => this.db.confirmarPreciosLocal()),
      responder: y((id, t) => this.db.responderResena(id, t)),
      publicarOferta: y((t, hasta) => this.db.publicarOferta(t, hasta)), quitarOferta: y(id => this.db.quitarOferta(id)),
      crearDescuento: y((...a) => this.db.crearDescuento(...a)), quitarDescuento: y(id => this.db.quitarDescuento(id)),
      revisarCodigo: codigo => this.db.revisarCodigo(codigo), usarCodigo: y(codigo => this.db.usarCodigo(codigo)),
      configurarEnvio: y(e => this.db.configurarEnvio(e)),
      moverEnvio: async (...a) => { try { await this.db.moverEnvio(...a); } finally { await this.cargarPedidosLocal(); } },
      denunciadas: () => this.db.ofertasDenunciadas(), resolverOferta: y((id, quitar) => this.db.resolverOferta(id, quitar)),
      solicitudes: () => this.db.solicitudesComercios(), resolver: y((id, si) => this.db.resolverSolicitud(id, si)),
      escanear: f => { this.alEscanear = f; this.setState({ scan: true }); },
      buscarNombre: async codigo => {
        const p = await this.db.buscarProducto(codigo).catch(() => null) || await buscarEnInternet(codigo).catch(() => null);
        return p ? p.nombre : '';
      },
      confirmar: (...a) => this.abrirConfirmacion(...a),
    };
  })();

  async abrirResenas(id, inicial) {
    const st = this.state.stores.find(x => x.id === id) || {};
    this.setState({ resumen: null, resena: { id, inicial, nombre: st.name || '', estado: 'buscando' } });
    await this.traerResenas(id);
  }

  async traerResenas(id) {
    const poner = x => { if (this._mounted) this.setState(st => (st.resena && st.resena.id === id ? { resena: { ...st.resena, ...x } } : null)); };
    try {
      const d = await this.db.resenas(this.state.hogarId, id);
      poner({ estado: 'listo', ...d, resenas: d.resenas.map(r => ({ ...r, cuando: haceCuanto(r.creada_en) })) });
    } catch (e) { console.error('[resenas]', e); poner({ estado: 'error' }); }
  }

  // Publicar o borrar la propia: se vuelve a leer lo que quedó guardado.
  async cambiarResena(f) {
    const id = this.state.resena.id;
    await f(id);
    this.setState(st => ({ resena: st.resena && { ...st.resena, inicial: 0 } }));
    await this.traerResenas(id);
    this.cargarPuntos();
  }

  async cargarMiembros() {
    try {
      this.setState({ miembros: await this.db.miembros(this.state.hogarId), miembrosError: '' });
    } catch (e) {
      console.error('[miembros]', e);
      this.setState({ miembrosError: navigator.onLine ? tr('No pudimos cargar los miembros.') : tr('Sin conexión: no podemos cargar los miembros.') });
    }
  }

  budget() { return this.state.budget == null ? presupuestoInicial() : this.state.budget; }
  total() { return this.state.items.reduce((a, i) => a + (i.done && !i.locked && i.unitPrice ? i.unitPrice * i.qty : 0), 0); }
  cerradoTotal() { return this.state.sessions.reduce((a, x) => a + x.total, 0); }
  patch(id, f) { this.setState(s => ({ items: s.items.map(i => i.id === id ? Object.assign({}, i, f(i)) : i) })); }

  // ── Quitar con "Deshacer" ──
  // El producto desaparece ya, pero en la base se borra recién cuando vence el tiempo de deshacer.
  ocultos = new Set();
  borrando = Promise.resolve();

  quitar(it) {
    this.confirmarQuitado();
    this.ocultos.add(it.id);
    this.setState(st => ({
      quitado: { it, lugar: st.items.findIndex(i => i.id === it.id) },
      items: st.items.filter(i => i.id !== it.id), compareId: null,
    }));
    this.porBorrar = it.id;
    this.relojQuitado = setTimeout(() => this.confirmarQuitado(), DESHACER_MS);
  }

  deshacer() {
    clearTimeout(this.relojQuitado);
    this.ocultos.delete(this.porBorrar);
    this.porBorrar = null;
    this.setState(st => {
      if (!st.quitado) return null;
      const { it, lugar } = st.quitado, items = st.items.slice();
      if (!items.some(i => i.id === it.id)) items.splice(lugar, 0, it);
      return { items, quitado: null };
    });
  }

  confirmarQuitado() {
    const id = this.porBorrar;
    if (!id) return this.borrando;
    clearTimeout(this.relojQuitado);
    this.porBorrar = null;
    this.setState({ quitado: null });
    this.borrando = this.guardar('delItem', { id }).then(r => {
      if (r && r.rechazado) this.ocultos.delete(id);
      if (!r || !r.encolado) return this.refrescar();
    });
    return this.borrando;
  }

  alOcultar = () => { if (document.hidden) this.confirmarQuitado(); else this.mirarPedidos(); };

  async cerrarCompra() {
    const s = this.state, nombre = storeName(s.stores, s.store), comercio = s.store;
    const va = i => i.done && !i.locked && i.unitPrice != null;
    const compradas = s.items.filter(va), tot = compradas.reduce((a, i) => a + i.unitPrice * i.qty, 0);
    const faltan = s.items.filter(i => !i.locked && !va(i)).map(i => i.name);
    const usados = s.sessions.map(x => x.store).concat([comercio]);
    const proximo = s.stores.find(st => usados.indexOf(st.id) === -1);
    const budget = this.budget(), fecha = hoyISO(); // la de ahora, aunque se guarde más tarde por falta de señal
    vibrar(25);
    this.setState(st => ({
      items: st.items.map(i => va(i) ? Object.assign({}, i, { locked: true, boughtName: nombre, boughtDate: hoyISO() }) : i),
      sessions: st.sessions.concat([{ fecha: hoyISO(), store: comercio, storeName: nombre, total: tot, count: compradas.length }]),
      store: proximo ? proximo.id : st.store, aviso: null,
      resumen: {
        total: fmt(tot), comercio: nombre, cuantos: compradas.length === 1 ? tr('1 producto') : tr('{0} productos', compradas.length),
        excedido: tot > budget, diferencia: tot > budget ? tr('por {0}', fmt(tot - budget)) : tr('{0} de {1}', fmt(budget - tot), fmt(budget)),
        faltan, proximo: proximo ? proximo.name : '',
        puntuar: this.state.puntajes && !this.state.puntajes.some(x => x.comercio_id === comercio && x.mio) ? comercio : null,
      },
    }));
    await this.confirmarQuitado(); // lo recién quitado no tiene que entrar en la compra
    const r = await this.guardar('cerrar', { comercio, fecha });
    if (r && r.encolado) { this.setState(st => ({ resumen: st.resumen && { ...st.resumen, puntuar: null } })); return; } // se puntúa cuando la compra esté guardada
    this.refrescar();
    const antes = s.puntos ? s.puntos.total : 0, p = await this.cargarPuntos();
    if (p && p.total > antes) this.setState(st => ({ resumen: st.resumen && { ...st.resumen, puntos: p.total - antes, puntosTotal: p.total } }));
  }

  toggle(it) {
    if (it.locked) return;
    if (!it.done && it.unitPrice == null) {
      const ref = priceIn(it, this.state.store);
      this.setState({ priceId: it.id, draft: aCifras(ref) });
      return;
    }
    if (!it.done) vibrar(12);
    this.patch(it.id, i => ({ done: !i.done }));
    this.guardar('setDone', { id: it.id, done: !it.done });
  }

  ponerPrecio(it, precio) {
    if (!(precio > 0)) return;
    const comercio = this.state.store;
    vibrar(12);
    this.patch(it.id, i => ({ unitPrice: precio, done: true, prices: comercio ? { ...i.prices, [comercio]: precio } : i.prices,
      seen: comercio ? { ...i.seen, [comercio]: { fecha: new Date().toISOString(), unidad: i.unit } } : i.seen, priceStore: comercio }));
    this.guardar('setPrice', { id: it.id, precio, comercio });
    if (!comercio) return; // el precio queda en el producto y pasa al historial al cerrar la compra
    this.guardar('guardarPrecio', { comercio, name: it.name, precio, unit: it.unit });
    if (it.unit === 'u') this.compartir(comercio, it.code, precio);
  }

  // ── Precios compartidos entre casas ──
  compartir(comercio, code, precio) {
    const st = this.state.stores.find(x => x.id === comercio);
    if (!this.state.comparte || !st || !st.localId || !/^\d{8,14}$/.test(code || '') || !(precio > 0)) return null;
    return this.guardar('compartirPrecio', { comercio, code, precio, visto: new Date().toISOString() });
  }

  async buscarPrecios(codigo, pedirUbicacion) {
    if (!this.state.comparte) return;
    const vigente = () => this._mounted && this.state.addOpen && this.state.addCode === codigo;
    this.setState({ cerca: { estado: 'buscando', filas: [] } });
    const st = this.state.stores.find(x => x.id === this.state.store);
    let pos = null;
    // con el comercio ubicado alcanza; si no, solo se usa el GPS cuando la persona lo pide
    if (!st || !st.localId) {
      if (pedirUbicacion) pos = await this.db.ubicacion().catch(() => null);
      if (!vigente()) return;
      if (!pos) { this.setState({ cerca: { estado: 'sinUbicacion', filas: [] } }); return; }
    }
    try {
      const filas = await this.db.mejoresPrecios(this.state.hogarId, codigo, st ? st.id : null, pos);
      if (vigente()) this.setState({ cerca: { estado: 'listo', filas: filas || [] } });
    } catch (e) {
      console.error('[precios]', e);
      if (vigente()) this.setState({ cerca: { estado: 'error', filas: [] } });
    }
  }

  // El valor medio de los demás comercios, si este precio queda muy lejos (suele ser un cero de más o de menos)
  precioRaro(precio) {
    const otros = this.state.cerca.filas.filter(f => !f.raro && !f.es_aca).map(f => f.precio).sort((a, b) => a - b);
    if (!otros.length || !(precio > 0)) return null;
    const m = (otros[(otros.length - 1) >> 1] + otros[otros.length >> 1]) / 2;
    return precio < m / 2 || precio > m * 2 ? m : null;
  }

  compartirEscaneado(nombre) {
    const precio = aMonto(this.state.precioAca), medio = this.precioRaro(precio);
    if (!medio) { this.guardarPrecioEscaneado(nombre); return; }
    this.abrirConfirmacion(tr('¿Seguro que sale {0}? En otros comercios está cerca de {1}.', fmt(precio), fmt(medio)),
      () => this.guardarPrecioEscaneado(nombre), { textoConfirmar: tr('Sí, está bien'), textoCancelar: tr('Corregir') });
  }

  async compararLista() {
    const ticket = this.pedidoConviene = {};
    const vigente = () => this._mounted && this.state.conviene && this.pedidoConviene === ticket;
    const { hogarId, stores, store, comparte } = this.state;
    const items = this.state.items.filter(i => !i.locked && !i.done);
    this.setState({ conviene: { estado: 'buscando' } });
    const st = stores.find(x => x.id === store);
    const gps = await this.db.ubicacion().catch(() => null);
    if (!vigente()) return;
    const pos = gps || (st && st.lat != null ? { lat: Number(st.lat), lng: Number(st.lng) } : null);
    if (!pos && !(st && st.localId && comparte)) { this.setState({ conviene: { estado: 'sinUbicacion' } }); return; }
    const codigos = [...new Set(items.filter(i => i.unit === 'u' && /^\d{8,14}$/.test(i.code || '')).map(i => i.code))];
    const deCasas = async () => {
      const r = await Promise.all(codigos.map(codigo => this.db.mejoresPrecios(hogarId, codigo, st ? st.id : null, pos).then(filas => ({ codigo, filas: filas || [] }))));
      return r;
    };
    const [supers, casas] = await Promise.allSettled([pos ? preciosDeSupermercados(pos, items) : [], comparte ? deCasas() : []]);
    if (!vigente()) return;
    if (supers.reason) console.error('[supermercados]', supers.reason);
    if (casas.reason) console.error('[conviene]', casas.reason);
    if (supers.reason && (casas.reason || !comparte || !navigator.onLine)) { this.setState({ conviene: { estado: 'error' } }); return; }
    const lugares = juntarLugares({ pos, supers: supers.value || [], comunidad: casas.value || [], stores, items });
    this.setState({ conviene: { estado: 'listo', lugares, items, conGps: !!gps, sinSupers: !!supers.reason, sinCasas: !!casas.reason } });
  }

  elegirRadio(km) {
    try { localStorage.setItem(RADIO_KEY, String(km)); } catch (e) {}
    this.setState({ radio: km });
  }

  async comprarAca(l) {
    this.setState(st => ({ conviene: { ...st.conviene, eligiendo: true, error: '' } }));
    const ok = await this.elegirLocal(l).catch(e => { console.error('[comprar]', e); return false; });
    if (!this._mounted) return;
    this.setState(st => (ok ? { conviene: null, tab: 'comprando' }
      : { conviene: st.conviene && { ...st.conviene, eligiendo: false, error: tr('No pudimos elegir ese comercio. Revisá la conexión y probá de nuevo.') } }));
  }

  async guardarPrecioEscaneado(nombre, confirmado) {
    const s = this.state, precio = confirmado || aMonto(s.precioAca), codigo = s.addCode;
    const raro = !confirmado && this.precioRaro(precio);
    const envio = this.compartir(s.store, codigo, precio);
    if (!envio) return;
    this.setState({ precioAca: '', precioGuardado: tr('Compartiendo…') });
    if (nombre) this.guardar('guardarPrecio', { comercio: s.store, name: nombre, precio, unit: 'u' });
    const r = await envio;
    if (!this._mounted || this.state.addCode !== codigo) return;
    this.setState({
      precioGuardado: r.encolado ? tr('Precio guardado. Se comparte cuando vuelva la señal.')
        : r.data ? (raro ? tr('Gracias. Como es muy distinto a los demás, puede tardar en recomendarse hasta que otra casa lo confirme.') : tr('Gracias, ya compartiste el precio.')) : tr('Este código no se puede comparar entre comercios.'),
    });
    if (r.data) this.buscarPrecios(codigo);
  }

  async participar(si) {
    this.setState({ comparte: si, comparteError: '' });
    try { await this.db.participar(this.state.hogarId, si); } catch (e) {
      console.error('[participar]', e);
      this.setState({ comparte: !si, comparteError: tr('No pudimos guardar el cambio. Revisá la conexión y probá de nuevo.') });
    }
  }

  step(it, d) {
    const q = otraCantidad(it.qty, it.unit, d);
    if (q === it.qty) return;
    this.patch(it.id, () => ({ qty: q }));
    this.guardar('setQty', { id: it.id, qty: q });
  }

  // Los precios se guardan por nombre: al renombrar, los ya cargados pasan al nombre nuevo.
  async editar(it, name, cat) {
    this.patch(it.id, () => ({ name, cat }));
    const envios = [this.guardar('editItem', { id: it.id, name, cat })];
    if (name !== it.name && !this.state.items.some(i => i.id !== it.id && i.name === name)) {
      for (const st of this.state.stores) {
        const precio = priceIn(it, st.id);
        if (precio) envios.push(this.guardar('guardarPrecio', { comercio: st.id, name, precio, unit: it.unit }));
      }
    }
    await Promise.all(envios);
    if (navigator.onLine) this.refrescar();
  }

  // Local elegido en el mapa: usa el comercio de la casa que ya sea ese, o lo agrega.
  async elegirLocal(l) {
    const { stores } = this.state, pos = { lat: l.lat, lng: l.lng };
    const usar = id => { this.setState({ store: id, mapa: false }); return true; };
    if (l.propio) return usar(l.propio);
    const llamado = n => stores.find(x => plano(x.name) === plano(n));
    const otro = x => x && x.lat != null && (l.lat == null || metros(x, l) > 150); // otra sucursal con el mismo nombre
    const base = l.nombre + (l.calle && otro(llamado(l.nombre)) ? ' ' + l.calle : '');
    let nombre = base, st = llamado(nombre);
    for (let n = 2; otro(st); n++) { nombre = base + ' ' + n; st = llamado(nombre); }
    if ((!st || st.lat == null) && !navigator.onLine) return false;
    const r = !st ? await this.guardar('addStore', { name: nombre, ...pos })
      : st.lat == null && l.lat != null ? await this.guardar('moverStore', { id: st.id, ...pos }) : null;
    if (r && (r.rechazado || r.encolado) && !st) return false;
    if (r && !r.encolado) await this.refrescar();
    if (!st) st = this.state.stores.find(x => x.name === nombre);
    if (!st) return false;
    usar(st.id);
    if (this.state.comparte && !st.localId && l.tipo) {
      // es un local público del mapa: queda listo para comparar precios. Los nombres escritos a mano no se comparten solos.
      this.db.vincularLocal(this.state.hogarId, st.id, pos, l.nombre.slice(0, 60), null)
        .then(() => this.refrescar()).catch(e => console.error('[vincular]', e));
    }
    return true;
  }

  async quitarComercio(st) {
    const antes = { stores: this.state.stores, store: this.state.store };
    this.setState(x => {
      const stores = x.stores.filter(y => y.id !== st.id);
      return { stores, store: x.store === st.id ? (stores[0] || { id: null }).id : x.store, storesError: '' };
    });
    const r = await this.guardar('delStore', { id: st.id });
    if (r && r.rechazado) this.setState({ ...antes, storesError: tr('No se pudo quitar {0} porque ya tiene compras guardadas.', st.name) });
    else if (!r || !r.encolado) this.refrescar();
  }

  abrirAgregar() {
    this.setState(st => ({ ...INSUMO_NUEVO, addOpen: true, addCat: (st.cats[0] || {}).id }));
  }

  abrirConfirmacion(mensaje, onOk, textos) {
    this.setState({ confirmar: { mensaje, onOk, ...textos } });
  }

  // Nombre puesto por la app (escaneado o elegido de un catálogo), con su categoría sugerida.
  ponerProducto(nombre, codigo, mas) {
    this.setState(st => ({
      addName: nombre, addAuto: nombre, ...mas,
      ...(!st.addCatElegida && { addCat: sugerirCategoria(nombre, codigo, st.cats, st.items) }),
    }));
  }

  // Vale igual si se escaneó desde la barra o desde "Agregar insumo".
  async onScanDecoded(codigo) {
    if (this.alEscanear) { // lo pidió el panel del comercio
      const f = this.alEscanear;
      this.alEscanear = null;
      this.setState({ scan: false });
      f(codigo);
      return;
    }
    this.setState(st => {
      const escrito = st.addOpen && st.addName.trim() && st.addName !== st.addAuto; // lo que la persona ya escribió, queda
      return {
        ...(st.addOpen ? {} : { ...INSUMO_NUEVO, addCat: sugerirCategoria('', codigo, st.cats, st.items) }),
        scan: false, addOpen: true, addCode: codigo, addOferta: null, addMarca: '',
        addFuente: '', addEstado: 'buscando', ...(!escrito && { addName: '', addAuto: '' }),
        cerca: SIN_PRECIOS, precioAca: '', precioGuardado: '', precioCambio: false,
      };
    }, () => this.buscarPrecios(codigo));
    const vigente = () => this._mounted && this.state.addOpen && this.state.addCode === codigo;
    // primero lo ya cargado en Shoply; si no está, los catálogos públicos
    const p = await this.db.buscarProducto(codigo).catch(() => null);
    if (!vigente()) return;
    const x = p || await buscarEnInternet(codigo).catch(() => null);
    if (!vigente()) return;
    if (this.state.addName.trim()) { this.setState({ addEstado: '', addMarca: (x && x.marca) || '' }); return; }
    if (!x) { this.setState({ addEstado: 'nuevo' }); return; }
    this.ponerProducto(x.nombre, codigo, { addEstado: 'hallado', addFuente: x.fuente || '', addMarca: x.marca || '', ...(['kg', 'L'].includes(x.unidad) && { addUnit: x.unidad }) });
  }

  usarCodigo(codigo) {
    this.setState({ addCode: codigo, cerca: SIN_PRECIOS, precioAca: '', precioGuardado: '', precioCambio: false, ...(!codigo && { addEstado: '' }) },
      () => { if (codigo) this.buscarPrecios(codigo); });
  }

  agregarInsumo() {
    const s = this.state, name = s.addName.trim(), code = s.addCode;
    if (!name) return;
    if (code && s.precioAca) this.guardarPrecioEscaneado(name);
    this.setState(st => ({
      items: st.items.concat([{ id: 'tmp' + st.nextId, name, cat: s.addCat, qty: s.addQty, unit: s.addUnit, unitPrice: null, done: false, code: code || 'sin código', prices: {} }]),
      nextId: st.nextId + 1, addOpen: false,
    }));
    this.guardar('addItem', { name, cat: s.addCat, qty: s.addQty, unit: s.addUnit, ...(code && { code }) }).then(() => this.refrescar());
    // si ya estaba en la base común, la base ignora el repetido
    if (code) this.db.altaProducto({ codigo: code, nombre: name, marca: s.addMarca, unidad: s.addUnit }).catch(() => {});
  }

  render() {
    const s = { ...this.state };

    if (s.fase === 'nuevaPassword') {
      return (
        <div className="app-shell">
          <NuevaPasswordScreen
            pass1={s.nuevaPass1}
            pass2={s.nuevaPass2}
            error={s.authError}
            onPass1={e => this.setState({ nuevaPass1: e.target.value })}
            onPass2={e => this.setState({ nuevaPass2: e.target.value })}
            onGuardar={async () => {
              this.setState({ authError: '' });
              if (s.nuevaPass1.length < 6) { this.setState({ authError: tr('La contraseña tiene que tener al menos 6 caracteres.') }); return; }
              if (s.nuevaPass1 !== s.nuevaPass2) { this.setState({ authError: tr('Las dos contraseñas no coinciden.') }); return; }
              try {
                await this.db.actualizarPassword(s.nuevaPass1);
                this.setState({ nuevaPass1: '', nuevaPass2: '' });
                await this.arrancar();
              } catch (e) {
                console.error('[nuevaPassword]', e);
                this.setState({ authError: errorDeCuenta(e, 'No pudimos guardar la contraseña') });
              }
            }}
          />
        </div>
      );
    }

    if (s.fase !== 'ok' || s.inicio) {
      return (
        <div className="app-shell">
          <AuthScreen
            loading={s.inicio || s.fase === 'cargando'}
            modoAlta={s.modoAlta}
            email={s.email} pass={s.pass} casa={s.casa} authError={s.authError}
            authTitulo={s.modoAlta ? tr('Crear la casa') : tr('Entrar a tu casa')}
            authAccion={s.modoAlta ? tr('Crear cuenta') : tr('Entrar')}
            authAlterna={s.modoAlta ? tr('Ya tengo cuenta') : tr('Crear una cuenta nueva')}
            onEmail={e => this.setState({ email: e.target.value })}
            onPass={e => this.setState({ pass: e.target.value })}
            onCasa={e => this.setState({ casa: e.target.value })}
            onAlterna={() => this.setState({ modoAlta: !s.modoAlta, authError: '' })}
            onAuth={async () => {
              this.setState({ authError: '' });
              try {
                if (s.modoAlta) {
                  const sesionNueva = await this.db.registrar(s.email.trim(), s.pass, s.casa.trim());
                  if (!sesionNueva) {
                    this.setState({ authError: tr('Te enviamos un mail para confirmar la cuenta. Abrilo y después entrá con "Ya tengo cuenta".'), modoAlta: false });
                    return;
                  }
                } else {
                  await this.db.entrar(s.email.trim(), s.pass);
                }
                await this.arrancar();
              } catch (e) {
                console.error('[onAuth]', e);
                this.setState({ fase: 'login', authError: errorDeCuenta(e, 'No pudimos entrar') });
              }
            }}
            recuperarAbierto={s.recuperarAbierto}
            recuperarEnviado={s.recuperarEnviado}
            recuperarEmail={s.recuperarEmail}
            onRecuperarEmail={e => this.setState({ recuperarEmail: e.target.value })}
            onAbrirRecuperar={() => this.setState({ recuperarAbierto: true, recuperarEnviado: false, recuperarEmail: s.email, authError: '' })}
            onEnviarRecuperacion={async () => {
              this.setState({ authError: '' });
              const correo = (s.recuperarEmail || '').trim();
              if (!correo) { this.setState({ authError: tr('Escribí tu email primero.') }); return; }
              try {
                await this.db.enviarRecuperacion(correo);
                this.setState({ recuperarEnviado: true });
              } catch (e) {
                console.error('[recuperar]', e);
                this.setState({ authError: errorDeCuenta(e, 'No pudimos enviar el mail') });
              }
            }}
            onVolverLogin={() => this.setState({ recuperarAbierto: false, recuperarEnviado: false, authError: '' })}
          />
        </div>
      );
    }

    const self = this;
    s.cats = s.cats.map(c => ({ ...c, name: nombreCat(c.name) }));

    const yaPedido = {}; // id del producto → comercio que lo está por traer
    (s.pedidos || []).filter(enCurso).forEach(p => (p.lista || []).forEach(id => { if (id) yaPedido[id] = p.comercio; }));
    const decorate = it => {
      const ref = priceIn(it, s.store);
      const dondeEsta = nombre => (nombre && nombre !== '—' ? tr(' en {0}', nombre) : it.unit === 'u' ? tr(' la u') : tr(' el {0}', it.unit));
      const hint = it.unitPrice != null
        ? fmt(it.unitPrice) + dondeEsta((it.priceStore && s.stores.find(x => x.id === it.priceStore)) ? storeName(s.stores, it.priceStore) : it.priceStoreName || storeName(s.stores, s.store))
        : (ref != null ? tr('{0} en {1}', fmt(ref), storeName(s.stores, s.store)) : tr('Sin precio cargado'));
      return {
        id: it.id, name: it.name, qtyLabel: qtyLabel(it),
        hint: it.locked ? (it.unitPrice == null ? tr('Comprado en {0} · {1}', it.boughtName || '—', qtyLabel(it)) : tr('Comprado en {0} · {1} × {2}', it.boughtName || '—', cantidad(it.qty), fmt(it.unitPrice)))
          : yaPedido[it.id] ? tr('Ya pedido a {0}', yaPedido[it.id]) : hint,
        hintCompra: qtyLabel(it) + (yaPedido[it.id] ? ' · ' + tr('Ya pedido a {0}', yaPedido[it.id]) : it.unitPrice != null ? tr(' a {0}', fmt(it.unitPrice)) : tr(', falta el precio')),
        locked: !!it.locked, editable: !it.locked,
        lockedTotal: it.locked && it.unitPrice != null ? fmt(it.unitPrice * it.qty) : '',
        done: !!it.done && !it.locked, pending: !it.done && !it.locked,
        hasPrice: it.unitPrice != null, noPrice: it.unitPrice == null,
        subtotalLabel: it.unitPrice != null ? fmt(it.unitPrice * it.qty) : '—',
        qty: cantidad(it.qty), cuanto: it.qty, unit: it.unit, unitPrice: it.unitPrice, precioRef: ref,
        cat: s.cats.find(c => c.id === it.cat) || null,
        onPonerPrecio: n => self.ponerPrecio(it, n),
        onToggle: () => self.toggle(it),
        onQuitar: () => self.quitar(it),
        onInc: () => self.step(it, 1),
        onDec: () => self.step(it, -1),
        onCompare: () => self.setState({ compareId: it.id }),
        onPrice: () => self.setState({ priceId: it.id, draft: aCifras(it.unitPrice || priceIn(it, s.store)) }),
      };
    };

    // si se borró una categoría, sus insumos se siguen viendo en "Otros"
    const huerfano = i => !s.cats.some(c => c.id === i.cat);
    const grupos = s.cats.concat([{ id: 'otros', name: tr('Otros'), color: '#cfd4db', otros: true }]).map(c => {
      const list = s.items.filter(i => !i.locked && (c.otros ? huerfano(i) : i.cat === c.id));
      return {
        id: c.id, name: c.name, color: c.color, initials: ini(c.name),
        countLabel: list.length === 1 ? tr('1 insumo') : tr('{0} insumos', list.length), items: list.map(decorate),
      };
    }).filter(g => g.items.length > 0);

    let estimadoLista = 0, estimadoConPrecio = 0;
    const pendientes = s.items.filter(i => !i.locked);
    pendientes.forEach(it => {
      let precioRef = it.unitPrice;
      if (precioRef == null) {
        const vals = Object.values(it.prices || {});
        if (vals.length) precioRef = vals.reduce((a, v) => a + v, 0) / vals.length;
      }
      if (precioRef != null) {
        estimadoLista += precioRef * it.qty;
        estimadoConPrecio++;
      }
    });
    const estimadoNota = estimadoConPrecio < pendientes.length
      ? (estimadoConPrecio ? tr('Con precio en {0} de {1} insumos', estimadoConPrecio, pendientes.length) : tr('Todavía no hay precios cargados')) : '';
    const desde = hoyISO(new Date(Date.now() - DIAS_COMPRADOS * 86400000));
    const comprados = s.items.filter(i => i.locked && (!i.boughtDate || i.boughtDate >= desde))
      .sort((a, b) => (b.boughtDate || '').localeCompare(a.boughtDate || '')).map(decorate);

    const nombresActivos = new Set(s.items.filter(i => !i.locked).map(i => i.name.trim().toLowerCase()));
    const porNombre = new Map();
    for (const it of s.items) {
      const key = it.name.trim().toLowerCase();
      if (!key || nombresActivos.has(key)) continue;
      const prev = porNombre.get(key);
      porNombre.set(key, { name: it.name, cat: it.cat, unit: it.unit, qty: it.qty, count: (prev ? prev.count : 0) + 1 });
    }
    const comprarDeNuevo = [...porNombre.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
      .map(f => ({
        label: f.name,
        onAdd: () => self.guardar('addItem', { name: f.name, cat: f.cat, qty: f.qty, unit: f.unit }).then(() => self.refrescar()),
      }));

    const total = this.total(), budget = this.budget();
    const excedido = total > budget;
    const restante = Math.abs(budget - total);
    const pct = Math.min(100, budget ? Math.round(total / budget * 100) : (total ? 100 : 0));
    const hechos = s.items.filter(i => i.done && !i.locked).length;
    const bloqueados = s.items.filter(i => i.locked).length;
    const pendientesItems = s.items.filter(i => !i.locked).length;

    // lo que está en el carrito más lo ya comprado hoy
    const deHoy = s.items.filter(i => i.done && i.unitPrice && (!i.locked || i.boughtDate === hoyISO()));
    // el envío y lo que el comercio cobró sin detallar no son de ninguna categoría: van en Otros
    const sinDetalle = s.sessions.filter(x => x.fecha === hoyISO()).reduce((a, x) => a + x.total, 0) - deHoy.filter(i => i.locked).reduce((a, i) => a + i.unitPrice * i.qty, 0);
    const catTotals = s.cats.concat([{ id: 'otros', name: tr('Otros'), color: '#cfd4db', otros: true }]).map(c => ({
      name: c.name, color: c.color,
      raw: deHoy.filter(i => (c.otros ? huerfano(i) : i.cat === c.id)).reduce((a, i) => a + i.unitPrice * i.qty, c.otros && sinDetalle >= 1 ? sinDetalle : 0),
    })).filter(c => c.raw > 0);
    const sum = catTotals.reduce((a, c) => a + c.raw, 0) || 1;

    const hoyStr = hoyISO();
    const sesionesHoy = s.sessions.filter(x => x.fecha === hoyStr);
    const sesionesAnteriores = s.sessions.filter(x => x.fecha !== hoyStr);
    const cerradoHoyTotal = sesionesHoy.reduce((a, x) => a + x.total, 0);
    const cerradoMesTotal = s.sessions.filter(x => (x.fecha || '').slice(0, 7) === hoyStr.slice(0, 7)).reduce((a, x) => a + x.total, 0);

    const tabs = TAB_DEFS.map(([id, name]) => ({
      id, name: tr(name),
      activa: s.tab === id,
      onPick: () => self.setState({ tab: id, addOpen: false, priceId: null, compareId: null }),
    }));

    const priceItem = s.items.find(i => i.id === s.priceId) || null;
    const draftNum = aMonto(s.draft);
    const cmp = s.items.find(i => i.id === s.compareId) || null;
    let compareRows = [], compareNota = '';
    if (cmp) {
      const vals = s.stores.map(st => ({ st, v: priceIn(cmp, st.id) })).filter(x => x.v != null);
      const min = vals.reduce((a, x) => Math.min(a, x.v), Infinity);
      const maxV = vals.reduce((a, x) => Math.max(a, x.v), 1);
      compareRows = vals.map(x => ({
        store: x.st.name, price: fmt(x.v), pct: Math.round(x.v / maxV * 100),
        barato: x.v === min,
      }));
      const best = vals.find(x => x.v === min);
      if (vals.length === 1) compareNota = tr('Por ahora sólo hay precio de {0}.', best.st.name);
      else if (best && maxV > min) compareNota = tr('Más barato en {0}. Con {1} ahorrás {2} contra el más caro.', best.st.name, qtyLabel(cmp), fmt((maxV - min) * cmp.qty));
      else if (best) compareNota = tr('Sale lo mismo en todos los comercios con precio.');
      else compareNota = tr('Todavía no hay precios guardados de este producto.');
    }

    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '00', '←'].map(k => ({
      label: k,
      onTap: () => self.setState(st => ({ draft: k === '←' ? st.draft.slice(0, -1) : (st.draft + k).slice(0, 8) })),
    }));

    const mostrarBanner = s.sinRed || s.pendientes > 0;
    const redTexto = s.sinRed
      ? (s.pendientes ? tr('Sin señal · {0} cambios guardados para sincronizar', s.pendientes) : tr('Sin señal · los cambios se guardan igual'))
      : (s.pendientes ? tr('{0} cambios esperando sincronizar', s.pendientes) : '');

    const filasCerca = s.cerca.filas;
    const aca = filasCerca.find(f => f.es_aca);
    const primeras = filasCerca.slice(0, 3);
    if (aca && !primeras.includes(aca)) primeras[2] = aca;
    const mejor = filasCerca[0] && !filasCerca[0].raro ? filasCerca[0] : null;
    const ahorro = aca && !aca.raro && mejor ? aca.precio - mejor.precio : 0;
    const nombreEscaneado = s.addName.trim();
    const comercioActual = s.stores.find(x => x.id === s.store);
    const comunidad = s.comparte == null ? null : {
      estado: s.comparte ? s.cerca.estado : 'inactiva',
      filas: primeras.map(f => ({
        id: f.local_id, nombre: f.nombre, precio: fmt(f.precio), mejor: f === mejor,
        detalle: (f.es_aca ? tr('Donde comprás ahora') : tr('A {0}', distancia(f.metros))) + ' · ' + haceCuanto(f.visto_en)
          + (f.raro ? tr(' · a confirmar') : f.oficial ? tr(' · lo informa el comercio') : f.casas > 1 ? tr(' · lo vieron {0} casas', f.casas) : ''),
      })),
      nota: ahorro > 0 ? tr('Son {0} menos que en {1}.', fmt(ahorro), aca.nombre) : '',
      onActivar: () => self.setState({ addOpen: false, tab: 'ajustes', ajuste: 'comunidad' }),
      onUbicarme: () => self.buscarPrecios(s.addCode, true),
      onReintentar: () => self.buscarPrecios(s.addCode),
      comercio: comercioActual ? comercioActual.name : '',
      ubicado: !!(comercioActual && comercioActual.localId),
      onUbicarComercio: () => self.setState({ ubicarId: s.store }),
      precioAca: s.precioAca,
      onPrecioAca: e => self.setState({ precioAca: e.target.value.replace(/\D/g, '').slice(0, 8) }),
      onGuardarPrecio: () => self.compartirEscaneado(nombreEscaneado),
      // si ya lo cargó esta casa hoy, no hace falta volver a preguntar
      confirmar: !aca || s.precioCambio || (aca.mio_en && esHoy(aca.mio_en)) ? null : {
        pregunta: tr('¿En {0} sale {1}?', aca.nombre, fmt(aca.precio)),
        onIgual: () => self.guardarPrecioEscaneado(nombreEscaneado, aca.precio),
        onCambio: () => self.setState({ precioCambio: true }),
      },
      guardado: s.precioGuardado,
    };

    const cv = s.conviene, listoCv = cv && cv.estado === 'listo';
    const comp = listoCv ? comparar(cv.lugares, cv.items, s.radio, s.store) : { filas: [], comparables: [], sin: [], dividir: null };
    const l0 = comp.filas[0], lAca = comp.filas.find(l => l.esAca), contra = lAca && lAca !== l0 ? lAca : comp.filas[1];
    const difLista = contra && contra.completo ? contra.total - l0.total : 0;
    // sin GPS la distancia sería desde el comercio elegido, no desde donde está la persona
    const aDistancia = l => (cv.conGps ? tr('A {0}', distancia(l.metros)) + ' · ' : '');
    const DE = { super: () => tr('Informado por el supermercado'), casa: x => tr('Visto por una casa {0}', haceCuanto(x.visto)), comercio: x => tr('Informado por el comercio {0}', haceCuanto(x.visto)), propio: x => tr('Lo cargaste {0}', haceCuanto(x.visto)) };
    const conPrecio = l => it => {
      const x = l.precios[it.id];
      return { id: it.id, nombre: it.name, nota: x ? (it.qty === 1 ? '' : qtyLabel(it) + tr(' a {0}', fmt(x.p)) + ' · ') + DE[x.origen](x) : tr('Sin precio en este comercio'), total: x ? fmt(x.p * it.qty) : '' };
    };
    const nombres = l => l.slice(0, 3).map(i => i.name).join(', ') + (l.length > 3 ? tr(' y {0} más', l.length - 3) : '');
    const conviene = {
      estado: cv ? cv.estado : '',
      eligiendo: !!(cv && cv.eligiendo),
      errorElegir: (cv && cv.error) || '',
      radios: RADIOS.map(km => ({ km, elegido: km === s.radio, onElegir: () => self.elegirRadio(km) })),
      ahorro: Math.round(difLista) > 0 ? tr('En {0} gastás unos {1} menos que en {2}.', l0.nombre, fmt(difLista), contra.nombre) : '',
      filas: comp.filas.map(l => ({
        id: l.clave, nombre: l.nombre, calle: l.calle || '', total: fmt(l.total), mejor: l === l0 && comp.filas.length > 1,
        detalle: aDistancia(l) + (l.con === comp.comparables.length ? tr('todos los precios') : tr('{0} de {1} precios', l.con, comp.comparables.length)),
        productos: cv.items.map(conPrecio(l)),
        onComprar: () => self.comprarAca(l),
      })),
      dividir: comp.dividir && {
        titulo: tr('En dos comercios ahorrás {0} más', fmt(comp.dividir.ahorro)),
        detalle: tr('{0} y {1}', l0.nombre, comp.dividir.lugar.nombre) + (cv.conGps ? tr(', a {0}', distancia(comp.dividir.lugar.metros)) : ''),
        partes: [
          { id: 'aca', titulo: tr('En {0}', l0.nombre), productos: comp.dividir.aca.map(conPrecio(l0)) },
          { id: 'alla', titulo: tr('En {0}{1}', comp.dividir.lugar.nombre, comp.dividir.lugar.calle ? ', ' + comp.dividir.lugar.calle : ''), productos: comp.dividir.alla.map(conPrecio(comp.dividir.lugar)) },
        ],
      },
      vacio: !listoCv ? '' : cv.sinSupers ? tr('No pudimos consultar los precios de los supermercados. Probá de nuevo en un rato.')
        : !cv.lugares.length && monedaActual() !== 'ARS' ? tr('Todavía no hay precios cerca para estos productos. Aparecen cuando tu casa u otras cercanas los cargan con el código de barras.')
        : !cv.lugares.length ? tr('No encontramos precios cerca para estos productos. Los supermercados se comparan por código de barras: escaneá los productos al agregarlos.')
          : tr('No hay precios suficientes a esta distancia. Probá con una mayor.'),
      notas: !listoCv ? [] : [
        comp.filas.length === 1 && tr('Por ahora solo hay precios de este comercio.'),
        comp.filas.some(l => l.con < comp.comparables.length) && tr('Donde falta un precio usamos el valor medio de los otros comercios.{0}', comp.filas.some(l => !l.completo) ? tr(' Los que tienen menos precios van al final.') : ''),
        l0 && comp.sin.length > 0 && tr('Sin precio cerca: {0}.', nombres(comp.sin)),
        l0 && cv.sinCasas && tr('No pudimos sumar los precios de otras casas.'),
        l0 && cv.sinSupers && tr('No pudimos consultar los precios de los supermercados. Probá de nuevo en un rato.'),
        monedaActual() === 'ARS' && tr('Los precios de supermercados son los que informan a Precios Claros y pueden cambiar en la góndola. Para consultarlos enviamos tu zona aproximada y los códigos de barras, sin tus datos.'),
      ].filter(Boolean),
    };

    if (s.resumen) this.ultimoResumen = s.resumen; // sigue a la vista mientras la ventana baja
    const sheetOpen = !!(s.priceId || s.compareId || s.addOpen || s.storeSheet || s.ubicarId || s.conviene || s.resumen || s.mapa || s.resena || s.verOfertas || s.verEnvios);
    if (s.resena) this.ultimaResena = s.resena;
    const conLugar = s.stores.find(x => x.lat != null);
    const zona = <Zona pref={s.ofertasPref} inicio={conLugar && { lat: Number(conLugar.lat), lng: Number(conLugar.lng) }} onUbicacion={() => self.db.ubicacion()} onCambiar={self.deOfertas.zona} />;
    const ofertas = (
      <ListaOfertas ofertas={s.ofertas} error={s.ofertasError} zona={zona} enLista={s.ofertasPref.enLista}
        onReintentar={self.deOfertas.abrir} onDenunciar={self.deOfertas.denunciar} onEnLista={self.deOfertas.enLista} />
    );
    // la del propio comercio no se le anuncia a quien la publicó
    const paraVer = s.ofertasPref.enLista ? (s.ofertas || []).filter(o => !o.propia) : [];
    const nuevas = paraVer.filter(o => !s.ofertasPref.vistas.includes(o.id)).length;
    const listaOfertas = paraVer.length > 0 && {
      nuevas, aviso: <AvisoOfertas ofertas={paraVer} nuevas={nuevas} onAbrir={() => { self.deOfertas.abrir(); self.setState({ ...CERRAR_HOJAS, verOfertas: true }); }} />,
    };
    // el último pedido: en curso, o uno que no pudo ser y todavía no se miró
    const ultimo = (s.pedidos || []).find(enCurso) || (s.pedidos || []).slice(0, 1).find(p => paraContar(p) && p.id !== this.pedidoVisto);
    const nuevosLocal = s.pedidosLocal.filter(p => p.estado === 'nuevo').length;
    const faltan = pendientes.filter(i => !i.done);
    if (s.verEnvios || s.ajuste === 'envios') this.enviosAbierto = true; // el mapa se baja recién la primera vez que se abre
    const pedirEnvio = (
      <Envios envios={s.envios} pedidos={s.pedidos} error={s.enviosError} items={faltan.filter(i => !yaPedido[i.id])} entrega={s.entrega}
        inicio={conLugar && { lat: Number(conLugar.lat), lng: Number(conLugar.lng) }} hacer={self.deEnvios} avisos={{ estado: s.avisos, ...self.deAvisos }} />
    );
    const verEnvios = () => { self.deEnvios.abrir(); self.setState({ ...CERRAR_HOJAS, verEnvios: true }); };
    const envios = {
      urgente: !!ultimo || nuevosLocal > 0,
      avisos: (
        <>
          {nuevosLocal > 0 && <AvisoEnvios nuevos={nuevosLocal} onAbrir={() => self.setState({ tab: 'ajustes', ajuste: 'micomercio' })} />}
          {(ultimo || (faltan.length > 0 && s.envios && s.envios.length > 0)) && <AvisoEnvios pedido={ultimo} onAbrir={verEnvios} />}
        </>
      ),
    };
    const onCloseSheets = () => self.setState({ ...CERRAR_HOJAS, scan: false, ubicarId: null });

    return (
      <div className="app-shell">
        {s.tab === 'lista' && (
          <ListaScreen
            estimado={estimadoConPrecio ? fmt(estimadoLista) : '—'}
            estimadoNota={estimadoNota}
            cobertura={estimadoConPrecio < pendientes.length ? tr('{0} de {1} precios', estimadoConPrecio, pendientes.length) : ''}
            porComprar={pendientes.length}
            faltan={pendientes.filter(i => !i.done).length}
            grupos={grupos}
            comprados={comprados}
            comprarDeNuevo={comprarDeNuevo}
            ofertas={listaOfertas}
            envios={envios}
            onOpenAdd={() => self.abrirAgregar()}
            onConviene={pendientes.some(i => !i.done) ? () => self.compararLista() : null}
          />
        )}

        {s.tab === 'comprando' && (
          <ComprandoScreen
            presupuestoMonto={fmt(budget)}
            comercioActual={storeName(s.stores, s.store)}
            sinComercio={!s.stores.some(x => x.id === s.store)}
            onOpenStoreSheet={() => self.setState({ storeSheet: true, storeDraft: '' })}
            excedido={excedido}
            pct={pct}
            restanteLabel={fmt(restante)}
            totalLabel={fmt(total)}
            avisoVisible={!!s.aviso}
            avisoTexto={s.aviso || ''}
            onCerrarAviso={() => self.setState({ aviso: null })}
            compraItems={s.items.filter(i => !i.locked).sort((a, b) => !!a.done - !!b.done).map(decorate)}
            onCerrarCompra={() => {
              const compradas = s.items.filter(i => i.done && !i.locked && i.unitPrice != null);
              if (!compradas.length) {
                self.setState({ aviso: tr('Tildá al menos un producto con precio antes de cerrar la compra.') });
                return;
              }
              if (!s.stores.some(x => x.id === s.store)) { self.setState({ storeSheet: true, storeDraft: '' }); return; } // toda compra es de un comercio
              const tot = compradas.reduce((a, i) => a + i.unitPrice * i.qty, 0);
              self.abrirConfirmacion(tr('¿Cerrar la compra en {0} por {1}? Después no se puede cambiar.', storeName(s.stores, s.store), fmt(tot)), () => self.cerrarCompra(), { textoConfirmar: tr('Cerrar'), textoCancelar: tr('Todavía no') });
            }}
          />
        )}

        {s.tab === 'gasto' && (
          <GastoScreen
            mes={mesActual()}
            totalMesLabel={fmt(cerradoMesTotal + total)}
            ahorroNota={s.sessions.length
              ? (s.sessions.length + (s.sessions.length === 1 ? tr(' compra cerrada · promedio ') : tr(' compras cerradas · promedio ')) + fmt(this.cerradoTotal() / s.sessions.length))
              : tr('Todavía no cerraste ninguna compra')}
            compraCurso={fmt(cerradoHoyTotal + total)}
            tiles={catTotals.map(c => ({ name: c.name, color: c.color, initials: ini(c.name), total: fmt(c.raw), pct: Math.round(c.raw / sum * 100), share: tr('{0}% del total', Math.round(c.raw / sum * 100)) }))}
            hayCerradas={sesionesHoy.length > 0}
            sesiones={sesionesHoy.map((x, i) => ({
              title: tr('Compra {0} · {1}', i + 1, x.storeName),
              sub: x.count === 1 ? tr('1 producto') : tr('{0} productos', x.count),
              total: fmt(x.total),
            }))}
            historial={sesionesAnteriores.map(x => ({
              title: fechaCorta(x.fecha) + ' · ' + x.storeName,
              sub: x.count === 1 ? tr('1 producto') : tr('{0} productos', x.count),
              total: fmt(x.total),
            }))}
          />
        )}

        {s.tab === 'ajustes' && (
          <AjustesScreen
            comparte={s.comparte}
            comparteError={s.comparteError}
            onParticipar={() => self.participar(!s.comparte)}
            comerciosUbicar={s.stores.map(st => ({ id: st.id, name: st.name, ubicado: !!st.localId, onUbicar: () => self.setState({ ubicarId: st.id }) }))}
            comercio={s.negocio && (seccion => (
              <>
                <Seccion {...seccion('ofertas', self.deOfertas.abrir)} titulo={tr('Ofertas cerca')} resumen={s.ofertas && s.ofertas.length ? String(s.ofertas.length) : ''}>{ofertas}</Seccion>
                <Seccion {...seccion('envios', self.deEnvios.abrir)} titulo={tr('Envíos a domicilio')} resumen={(s.pedidos || []).some(enCurso) ? tr('En curso') : ''}>{this.enviosAbierto && pedirEnvio}</Seccion>
                <MiComercio desdeAviso={s.desdeAviso} seccion={seccion('micomercio')} comercio={s.negocio.comercio} pedidos={s.pedidosLocal} avisos={{ estado: s.avisos, ...self.deAvisos }} hacer={self.delNegocio} />
                {s.negocio.administra && <PedidosComercios seccion={seccion('pedidos')} pendientes={s.negocio.pendientes} hacer={self.delNegocio} />}
              </>
            ))}
            moneda={monedaActual()}
            onMoneda={id => self.cambiarMoneda(id)}
            extra={Futuro && (seccion => <Suspense fallback={null}><Futuro seccion={seccion} puntos={s.puntos ? s.puntos.total : 0} /></Suspense>)}
            onPuntos={self.deDescuentos.abrir}
            canje={s.puntos && s.puntos.codigos && <Descuentos puntos={s.puntos} descuentos={s.descuentos} error={s.descuentosError} zona={zona} hacer={self.deDescuentos} />}
            puntos={s.puntos && { total: s.puntos.total, movimientos: s.puntos.movimientos.map(m => ({ puntos: m.puntos, titulo: ({ compra: tr('Compra en '), resena: tr('Reseña de '), canje: '' }[m.motivo]) + (m.detalle || tr('un comercio')), fecha: haceCuanto(m.creado_en) })) }}
            abierta={s.ajuste}
            onAbrir={id => self.setState({ ajuste: id })}
            catsResumen={s.cats.length + (s.cats.length === 1 ? tr(' categoría') : tr(' categorías'))}
            catsEdit={s.cats.map(c => {
              const n = s.items.filter(i => i.cat === c.id).length;
              return {
                name: c.name, color: c.color, initials: ini(c.name),
                countLabel: n === 1 ? tr('1 insumo') : tr('{0} insumos', n),
                onDelete: () => self.abrirConfirmacion(tr('¿Quitar la categoría "{0}"?{1}', c.name, n ? tr(' Sus productos pasan a "Otros".') : ''), () => {
                  self.setState(st => ({ cats: st.cats.filter(x => x.id !== c.id) }));
                  self.guardar('delCat', { id: c.id }).then(() => self.refrescar());
                }),
              };
            })}
            newCat={s.newCat}
            onNewCat={e => self.setState({ newCat: e.target.value })}
            onAddCat={() => {
              const n = s.newCat.trim(); if (!n) return;
              const color = PALETTE[s.cats.length % PALETTE.length];
              self.setState({ newCat: '' });
              self.guardar('addCat', { name: n, color }).then(() => self.refrescar());
            }}
            storesResumen={s.stores.length + (s.stores.length === 1 ? tr(' comercio') : tr(' comercios'))}
            storesEdit={s.stores.map(st => ({
              name: st.name, puntaje: (s.puntajes || []).find(x => x.comercio_id === st.id), onResenas: s.puntajes && (() => self.abrirResenas(st.id)),
              onDelete: () => self.abrirConfirmacion(tr('¿Quitar {0}? {1}', st.name, s.sessions.some(x => x.store === st.id)
                ? tr('Tus compras ahí se conservan.') : tr('Se borran también los precios que cargaste ahí.')), () => self.quitarComercio(st)),
            }))}
            storesError={s.storesError}
            newStore={s.newStore}
            onNewStore={e => self.setState({ newStore: e.target.value })}
            onAddStore={() => {
              const n = s.newStore.trim(); if (!n) return;
              self.setState({ newStore: '' });
              self.guardar('addStore', { name: n }).then(() => self.refrescar());
            }}
            budgetInput={s.budgetText != null ? s.budgetText : String(Math.round(budget))}
            onBudgetType={e => {
              const limpio = (e.target.value || '').replace(/[^0-9]/g, '').slice(0, 8);
              self.setState({ budgetText: limpio, budget: limpio ? parseInt(limpio, 10) : 0 });
            }}
            onBudgetBlur={() => { self.setState({ budgetText: null }); self.guardar('setBudget', { monto: budget }); }}
            onBudgetUp={() => { self.setState({ budget: budget + pasoPresupuesto() }); self.guardar('setBudget', { monto: budget + pasoPresupuesto() }); }}
            onBudgetDown={() => { const v = Math.max(0, budget - pasoPresupuesto()); self.setState({ budget: v }); self.guardar('setBudget', { monto: v }); }}
            miembrosResumen={s.miembros ? s.miembros.length + (s.miembros.length === 1 ? tr(' persona') : tr(' personas')) : ''}
            onAbrirMiembros={() => self.cargarMiembros()}
            miembrosError={s.miembrosError}
            miembros={s.miembros && s.miembros.map(m => ({
              email: m.email, soyYo: m.soy_yo, initials: ini(m.email),
              detalle: tr('{0} · desde el {1}', m.rol === 'dueño' ? tr('Dueño de la casa') : tr('Miembro'), new Date(m.desde).toLocaleDateString(region())),
            }))}
            invitando={s.invitando}
            inviteMsg={s.inviteMsg}
            onInvitar={async () => {
              self.setState({ invitando: true, inviteMsg: '' });
              try {
                const codigo = await self.db.crearInvitacion(s.hogarId);
                const link = window.location.origin + window.location.pathname + '?invite=' + codigo;
                try {
                  await navigator.clipboard.writeText(link);
                  self.setState({ inviteMsg: tr('Link copiado — compartilo con quien quieras sumar a la casa.') });
                } catch (e) {
                  self.setState({ inviteMsg: link });
                }
              } catch (e) {
                self.setState({ inviteMsg: tr('No pudimos generar la invitación') });
              } finally {
                self.setState({ invitando: false });
              }
            }}
            onSalir={async () => { await self.confirmarQuitado(); await apagarAvisos(self.db).catch(e => console.warn('[avisos]', e.message)); await self.db.salir(); if (self.desuscribir) self.desuscribir(); self.setState({ fase: 'login', items: [], cats: [], stores: [], sessions: [], miembros: null, puntos: null, puntajes: null, negocio: null, ofertas: null, descuentos: null, ofertasPref: OFERTAS_NUEVO, envios: null, pedidos: null, pedidosLocal: [], entrega: null }); guardarEntrega(null); clearInterval(self.relojPedidos); try { localStorage.removeItem(OFERTAS_KEY); localStorage.removeItem(PUNTOS_KEY); } catch (e) {} }}
          />
        )}

        {mostrarBanner && <OfflineBanner text={redTexto} onSync={() => this.sincronizar()} />}
        {s.quitado && (
          <div className="quitado">
            <div key={s.quitado.it.id} role="status" className="aparece" style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 52, padding: '0 6px 0 18px', borderRadius: 26, background: C.activo, color: C.sobreActivo, boxShadow: '0 6px 20px rgba(20,25,32,.3)' }}>
              <span style={{ flex: 1, minWidth: 0, font: texto(500, 15, 1.3), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tr('Quitaste {0}', s.quitado.it.name)}</span>
              <Boton onClick={() => self.deshacer()} style={{ flex: 'none', minHeight: 44, padding: '0 14px', font: texto(700, 15), textDecoration: 'underline', textUnderlineOffset: 4 }}>{tr('Deshacer')}</Boton>
            </div>
          </div>
        )}
        <TabBar tabs={tabs} enCarrito={hechos} onScan={() => { self.alEscanear = null; self.setState({ ...CERRAR_HOJAS, ubicarId: null, scan: true }); }} />

        <div
          onClick={onCloseSheets}
          style={{
            position: 'absolute', inset: 0, background: 'rgba(25,29,36,.55)', zIndex: 40,
            opacity: sheetOpen ? 1 : 0, pointerEvents: sheetOpen ? 'auto' : 'none',
            transition: 'opacity 420ms cubic-bezier(0.32, 0.72, 0, 1)',
          }}
        />

        <StoreSheet
          open={!!s.storeSheet}
          storePick={s.stores.map(st => ({
            name: st.name,
            elegido: s.store === st.id,
            onPick: () => self.setState({ store: st.id, storeSheet: false }),
          }))}
          storeDraft={s.storeDraft || ''}
          onStoreDraft={e => self.setState({ storeDraft: e.target.value })}
          onStoreDraftOk={() => {
            const n = (s.storeDraft || '').trim(); if (!n) return;
            self.setState({ storeSheet: false, storeDraft: '' });
            self.guardar('addStore', { name: n }).then(() => self.refrescar()).then(() => {
              const nuevo = self.state.stores.find(x => x.name === n);
              if (nuevo) self.setState({ store: nuevo.id });
            });
          }}
          onMapa={() => self.setState({ storeSheet: false, mapa: true })}
          onClose={onCloseSheets}
        />

        <MapaSheet
          open={s.mapa}
          propios={s.stores.filter(st => st.lat != null && st.lng != null).map(st => ({ id: st.id, nombre: st.name, lat: st.lat, lng: st.lng }))}
          onUbicacion={() => self.db.ubicacion(false, true)}
          onElegir={l => self.elegirLocal(l)}
          onClose={onCloseSheets}
        />

        <PriceSheet
          open={!!priceItem}
          itemName={priceItem ? priceItem.name : ''}
          itemHint={priceItem ? (tr('Precio por {0} · {1}', unidad(priceItem.unit), storeName(s.stores, s.store))) : ''}
          sinPrecio={!draftNum}
          draftLabel={fmt(draftNum)}
          draftNota={priceItem ? (tr('Cantidad {0} → subtotal {1}', qtyLabel(priceItem), fmt(draftNum * priceItem.qty))) : ''}
          montosRapidos={montosRapidos().map(v => ({
            label: miles(v),
            onTap: () => self.setState({ draft: aCifras(v) }),
          }))}
          keys={keys}
          onClose={onCloseSheets}
          onOk={() => { if (!draftNum) return; if (priceItem) self.ponerPrecio(priceItem, draftNum); self.setState({ priceId: null, draft: '' }); }}
        />

        <CompareSheet
          open={!!cmp}
          id={cmp ? cmp.id : null}
          cat={cmp ? cmp.cat : null}
          cats={s.cats}
          onEditar={cmp && !cmp.locked ? (n, c) => self.editar(cmp, n, c) : null}
          name={cmp ? cmp.name : ''}
          barcode={cmp && /\d/.test(cmp.code || '') ? tr('Código {0}', cmp.code) : ''}
          qtyLabel={cmp ? qtyLabel(cmp) : ''}
          onQtyUp={() => cmp && self.step(cmp, 1)}
          onQtyDown={() => cmp && self.step(cmp, -1)}
          rows={compareRows}
          nota={compareNota}
          onClose={onCloseSheets}
          onEliminar={cmp && !cmp.locked ? () => self.quitar(cmp) : null}
        />

        <CierreSheet
          open={!!s.resumen}
          datos={s.resumen || self.ultimoResumen}
          onPuntuar={(id, v) => self.abrirResenas(id, v)}
          onSeguir={onCloseSheets}
          onGasto={() => self.setState({ resumen: null, tab: 'gasto' })}
          onClose={onCloseSheets}
        />

        <Hoja open={s.verOfertas} titulo={tr('Ofertas cerca')} onClose={onCloseSheets}>{ofertas}</Hoja>

        <Hoja open={s.verEnvios} titulo={tr('Envíos a domicilio')} onClose={onCloseSheets}>
          {this.enviosAbierto && pedirEnvio}
        </Hoja>

        <ResenaSheet
          open={!!s.resena}
          comercio={(s.resena || self.ultimaResena || {}).nombre || ''}
          datos={s.resena || self.ultimaResena}
          inicial={s.resena ? s.resena.inicial : 0}
          onEnviar={(puntaje, opinion) => self.cambiarResena(id => self.db.resenar(s.hogarId, id, puntaje, opinion))}
          onBorrar={() => self.cambiarResena(id => self.db.borrarResena(id))}
          onDenunciar={r => self.db.denunciarResena(s.hogarId, s.resena.id, r)}
          onReintentar={() => self.traerResenas(s.resena.id)}
          onClose={onCloseSheets}
        />

        <ConfirmDialog
          open={!!s.confirmar}
          mensaje={s.confirmar ? s.confirmar.mensaje : ''}
          textoConfirmar={s.confirmar ? s.confirmar.textoConfirmar : undefined}
          textoCancelar={s.confirmar ? s.confirmar.textoCancelar : undefined}
          onCancelar={() => self.setState({ confirmar: null })}
          onConfirmar={() => {
            const cb = s.confirmar && s.confirmar.onOk;
            self.setState({ confirmar: null });
            if (cb) cb();
          }}
        />

        <AddItemSheet
          open={s.addOpen}
          name={s.addName}
          onName={e => {
            const v = e.target.value;
            self.setState({ addName: v, ...(!v.trim() && { addOferta: null }) });
          }}
          estado={s.addEstado}
          fuente={s.addFuente}
          comunidad={comunidad}
          onEtiqueta={() => self.setState({ busca: { modo: 'etiqueta' } })}
          onBuscar={() => self.setState({ busca: { modo: 'nombre', texto: s.addName.trim() } })}
          codigo={s.addCode}
          oferta={s.addOferta}
          onCodigo={c => self.usarCodigo(c)}
          onEscanear={() => { self.alEscanear = null; self.setState({ scan: true }); }}
          cats={s.cats.map(c => ({
            name: c.name, color: c.color, initials: ini(c.name),
            elegida: s.addCat === c.id,
            onPick: () => self.setState({ addCat: c.id, addCatElegida: true }),
          }))}
          qtyLabel={qtyLabel({ qty: s.addQty, unit: s.addUnit })}
          onQtyUp={() => self.setState(st => ({ addQty: otraCantidad(st.addQty, st.addUnit, 1) }))}
          onQtyDown={() => self.setState(st => ({ addQty: otraCantidad(st.addQty, st.addUnit, -1) }))}
          units={['u', 'kg', 'L'].map(u => ({
            name: unidad(u), nombreLargo: { u: tr('Unidades'), kg: tr('Kilos'), L: tr('Litros') }[u], elegida: s.addUnit === u,
            onPick: () => self.setState(st => ({ addUnit: u, addQty: u === 'u' ? Math.max(1, Math.round(st.addQty)) : st.addQty })),
          }))}
          onClose={onCloseSheets}
          onAdd={() => self.agregarInsumo()}
        />

        <ScanSheet open={s.scan} onDecoded={codigo => self.onScanDecoded(codigo)} onClose={() => self.setState({ scan: false })} />

        <BuscarSheet
          pedido={s.busca}
          onClose={() => self.setState({ busca: null })}
          onElegir={p => {
            // con un código ya escaneado, vale el del envase y no el del catálogo
            self.ponerProducto(p.nombre, s.addCode || p.codigo, { busca: null, addAuto: '', addOferta: s.addCode ? null : p, addMarca: p.marca || '', addEstado: '', addFuente: '' });
          }}
        />

        <ConvieneSheet open={!!s.conviene} {...conviene} onReintentar={() => self.compararLista()} onClose={onCloseSheets} />

        <UbicarSheet
          comercio={s.stores.find(x => x.id === s.ubicarId) || null}
          onBuscar={async () => {
            const pos = await self.db.ubicacion(true);
            return { pos, locales: await self.db.localesCerca(s.hogarId, pos) };
          }}
          onElegir={async (comercio, pos, nombre, local) => {
            const localId = await self.db.vincularLocal(s.hogarId, comercio.id, pos, nombre, local);
            if (comercio.lat == null) self.guardar('moverStore', { id: comercio.id, ...pos });
            self.setState(st => ({ ubicarId: null, stores: st.stores.map(x => (x.id === comercio.id ? { ...x, localId, ...(x.lat == null && pos) } : x)) }),
              () => { if (self.state.addOpen && self.state.addCode) self.buscarPrecios(self.state.addCode); });
          }}
          onClose={() => self.setState({ ubicarId: null })}
        />
      </div>
    );
  }
}
