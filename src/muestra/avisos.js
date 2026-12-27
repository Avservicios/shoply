// En la muestra no llega ningún aviso: solo se ve cómo se prenden.
let prendidos = false;
export const estadoAvisos = async () => (prendidos ? 'prendido' : 'apagado');
export const prenderAvisos = async () => { prendidos = true; };
export const apagarAvisos = async () => { prendidos = false; };
export const renovarAvisos = async () => {};
export const escucharAvisos = () => () => {};
