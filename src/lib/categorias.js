// Adivina la categoría de un producto para no mandar todo a Almacén. Siempre se puede cambiar a mano.
const plano = t => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Gana la primera regla que coincide: las excepciones ("dulce de leche") van antes que lo general ("leche").
const REGLAS = [
  ['farmacia', /\b(alcohol en gel|agua oxigenada|curitas?|gasas?|ibuprofeno|paracetamol|aspirinas?|termometro|apositos?|jarabe|vendas?|preservativos?|protector solar)\b/],
  ['almacen', /\b(dulce de (leche|batata|membrillo)|leche (en polvo|condensada)|(pure|salsa|extracto) de tomate|tomates? (triturado|perita en lata)|caldos?|sopas?|mayonesa|vinagre|galletitas?|alfajor(es)?|lavandina|detergente|jabon|papas fritas|atun|arvejas?|choclo en|pan rallado|yerba|cafe|te|cacao)\b/],
  ['ferreteria', /\b(tornillos?|clavos?|tarugos?|lamparas?|lamparitas?|foco|pilas?|enchufes?|cables?|cinta aisladora|pintura|pincel|lija|martillo|destornillador)\b/],
  ['bebidas', /\b(agua|gaseosas?|coca cola|coca-cola|pepsi|sprite|fanta|7up|seven up|cervezas?|vinos?|fernet|jugos?|soda|aperitivo|tonica|isotonica|energizante|gatorade|sidra|champagne)\b/],
  ['frescos', /\b(leche|yogur(es|t)?|quesos?|manteca|crema|ricota|muzzarella|mozzarella|huevos?|jamon|salame|salchichas?|carnes?|pollo|pescado|milanesas?|hamburguesas?|tomates?|papas?|cebollas?|lechuga|zanahorias?|bananas?|manzanas?|naranjas?|limon(es)?|peras?|frutas?|verduras?|fiambres?|postre|flan)\b/],
];

export function sugerirCategoria(nombre, codigo, cats, items) {
  const n = plano(nombre), existe = id => cats.some(c => c.id === id);
  // lo que esta casa ya eligió para el mismo producto vale más que cualquier regla
  const previo = [...items].reverse().find(i => existe(i.cat) && ((codigo && i.code === codigo) || (n && plano(i.name) === n)));
  if (previo) return previo.cat;
  const deNombre = x => cats.find(c => plano(c.name) === x);
  const regla = REGLAS.find(([cat, re]) => re.test(n) && deNombre(cat));
  return ((regla && deNombre(regla[0])) || deNombre('almacen') || cats[0] || {}).id;
}
