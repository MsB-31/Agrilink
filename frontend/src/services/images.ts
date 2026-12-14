/** Préparation des photos avant envoi : redimensionnement et conversion en WebP (écoconception). */

export const MAX_PHOTOS = 3;
const MAX_INPUT_BYTES = 10 * 1024 * 1024;

export async function prepareImage(file: File, maxPx = 900, quality = 0.78): Promise<File> {
  if (!file.type.startsWith("image/")) throw new Error("Le fichier choisi n'est pas une image.");
  if (file.size > MAX_INPUT_BYTES) throw new Error("Image trop lourde (10 Mo maximum).");
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, maxPx / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/webp", quality));
  if (!blob) return file; // navigateur sans WebP : le serveur convertira
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
}
