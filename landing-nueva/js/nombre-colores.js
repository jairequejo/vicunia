/**
 * Colores de arranque según el nombre. Es solo una sugerencia: si el nombre sirve para
 * cualquiera o no se reconoce, van colores neutros, y lo que elija el cliente siempre manda.
 */
const ELLA = "abigail agnes aimee ainhoa anabel anahi angeles annette ariadne astrid beatriz belen betsabe betty brigitte carmen carol caroline catherine charlotte chantal cielo clotilde concepcion consuelo cristel dafne daisy damaris danae deysi denisse dolores doris edith eileen elisabeth elizabeth ellen esmeralda estefany esther eunice evelyn fanny flor gisel gisele giselle gladys grace guadalupe hanny haydee heidy helen ines ingrid iris irene isabel isabelle ivette ivonne jacqueline janet jasmin jazmin jennifer jenny jessy jhoselyn joselyn judith julie karen karin katherine katy kelly kimberly leonor leslie lesly liset lisbeth lizbeth lizeth lizet lourdes lucero luz mabel maite margot maricarmen maricielo marisol maribel marilu marilyn marlene mary mayte melany melanie mercedes mery michelle milagro milagros miriam mirian monserrat montserrat nancy naomi nataly nathalie nayeli nelly nicol nicole nieves nikol noemi nohemi olga paz pierina pilar raquel rocio rosario rosmery ruby rut ruth salome sarai sharon sheyla shirley socorro sofie sol soledad stefany stephanie susan tatiana thais trinidad vivian xiomara yamile yanet yaneth yazmin yamilet yamileth yesenia yolanda zoe".split(" ");
const EL = "aaron abel abraham adan adriel aldair alan alfonso andre andres angel axel bautista benjamin borja brayan bryan caleb carlos cesar christian cristhian cristian cristobal damian daniel dante david dayron derek dylan edgar edison eduard edwin efrain elias eliel eliseo emanuel enrique erick erik ethan ezequiel fabian felipe felix fermin fidel frank franklin gabriel gael garcia gaspar geremias german gerson gian gilmer giovanni hector henry hernan ian ignacio iker isaac isai isaias ismael israel ivan jack jaime jair javier jean jefferson jeremias jeremy jerson jesus jhon jhonatan jhordan jimmy joan joaquin joel john johan jonas jonathan jordan jorge jose joseph joshua josue juan jordy julian junior justin kevin leandro leonel lian liam lionel louis luca lucas luis manuel marcel martin mateo matias matthew maximiliano miguel milan misael moises nahum nathan neymar nelson nicolas noel oliver omar oscar patrick percy rafael ramon raul renzo rene roger roman ronald ruben samir samuel sebastian simon stalin steven thiago tomas uriel valentin victor vicente walter wilder william wilmer wilson xavier yahir yair yordan zaid".split(" ");
/** Terminan en «a» u «o» pero se usan para cualquiera, o el final engaña. */
const AMBOS = "alexis alex andy angie ariel cruz dani dayan francis gabi jade jael kenyi kim lee luzmar mar max nico nikita noa noah pat reyes robin ruan sam sasha santos valen yael yeray yuri vicunia".split(" ");

const simple = (texto) => String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").trim();

/** "f", "m" o "" cuando no se sabe. En nombres compuestos manda el primero: María José, José María. */
export function generoDe(nombre) {
  const primero = simple(nombre).split(/\s+/)[0] || "";
  if (primero.length < 3 || AMBOS.includes(primero)) return "";
  if (ELLA.includes(primero)) return "f";
  if (EL.includes(primero)) return "m";
  if (primero.endsWith("a")) return "f";
  if (primero.endsWith("o")) return "m";
  return "";
}

/** Dos colores por género. Cada uno prueba primero el código de la carta del panel. */
export const COLORES_NOMBRE = {
  f: ["rosado fucsia", "blanco"],
  m: ["azul-2 azul", "blanco"],
  "": ["violeta", "amarillo-mango amarillo-girasol"],
};
/** Combinación del clicker para cada caso. */
export const COMBO_NOMBRE = { f: "lavanda", m: "mar", "": "arcoiris" };
