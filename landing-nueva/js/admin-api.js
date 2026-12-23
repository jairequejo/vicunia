import { createClient } from "../vendor/supabase-2.121.0.js";
import { catalogConfig } from "./catalog-config.js?v=1";

export const adminClient = createClient(catalogConfig.url, catalogConfig.publishableKey, {
  auth: { storageKey: "vicunia.admin.auth.v1", persistSession: true,
    autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
});

export async function checkAdmin() {
  const { data: { user }, error: userError } = await adminClient.auth.getUser();
  if (userError || !user) return false;
  const { data, error } = await adminClient.rpc("vicunia_admin_status");
  if (error) throw new Error("Falta activar el panel en Supabase o tu cuenta todavía no está autorizada.");
  return data === true;
}

export async function loadAdminData() {
  const [products, colors] = await Promise.all([
    adminClient.from("catalogo_modelos").select("*").order("orden").order("id"),
    adminClient.from("catalogo_colores").select("*").order("orden").order("id"),
  ]);
  if (products.error || colors.error) throw new Error("No se pudo cargar el catálogo. Revisa la conexión y la activación del panel.");
  return { products: products.data, colors: colors.data };
}

export async function saveProduct(product, isNew) {
  const query = isNew ? adminClient.from("catalogo_modelos").insert(product)
    : adminClient.from("catalogo_modelos").update(product).eq("id", product.id);
  const { data, error } = await query.select("id").single();
  if (error || !data) throw new Error(error?.code === "23505" ? "Ya existe ese código de producto." : "No se pudo guardar el producto. Revisa tus permisos y la conexión.");
}

export async function saveColor(color, isNew) {
  const query = isNew ? adminClient.from("catalogo_colores").insert(color)
    : adminClient.from("catalogo_colores").update(color).eq("id", color.id);
  const { data, error } = await query.select("id").single();
  if (error || !data) throw new Error(error?.code === "23514" && /material/.test(error.message || "") ? NEEDS_SQL : error?.code === "23505" ? "Ya existe ese código de color." : "No se pudo guardar el color. Revisa tus permisos y la conexión.");
}

const NEEDS_SQL = "Falta activar esta función: ejecuta MATERIALES_Y_BORRAR_FILAMENTOS.sql en el SQL Editor de Supabase.";

/** Borrado definitivo. La base solo lo permite a la cuenta administradora. */
export async function deleteColor(id) {
  const { data, error } = await adminClient.from("catalogo_colores").delete().eq("id", id).select("id");
  if (error?.code === "42501") throw new Error(NEEDS_SQL);
  if (error || !data?.length) throw new Error("No se pudo borrar el filamento. Revisa tu conexión y recarga el panel.");
}

/** Cambios de un toque desde la lista: envía solo los campos indicados. */
async function patchRow(table, id, fields) {
  const { data, error } = await adminClient.from(table).update(fields).eq("id", id).select("id").single();
  if (error || !data) throw new Error("No se guardó el cambio. Revisa tu conexión e inténtalo otra vez.");
}
export const patchProduct = (id, fields) => patchRow("catalogo_modelos", id, fields);
export const patchColor = (id, fields) => patchRow("catalogo_colores", id, fields);

export async function importProducts(products) {
  const { data, error } = await adminClient.from("catalogo_modelos").insert(products).select("id");
  if (error) throw new Error("No se pudieron importar. Recarga el panel para comprobar si esos códigos ya existen.");
  return data.length;
}

export async function uploadProductImage(file) {
  const extensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  if (!extensions[file.type] || file.size > 5 * 1024 * 1024) throw new Error("Usa una imagen JPG, PNG o WebP de hasta 5 MB.");
  const name = `productos/${crypto.randomUUID()}.${extensions[file.type]}`;
  const { error } = await adminClient.storage.from("vicunia-catalogo").upload(name, file,
    { contentType: file.type, cacheControl: "3600", upsert: false });
  if (error) throw new Error("No se pudo subir la imagen. Revisa el acceso al catálogo de imágenes.");
  return adminClient.storage.from("vicunia-catalogo").getPublicUrl(name).data.publicUrl;
}
