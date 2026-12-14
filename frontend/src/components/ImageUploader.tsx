import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { MAX_PHOTOS, prepareImage } from "../services/images";

/** Sélection de photos (3 maximum) avec prévisualisation. Les images sont compressées en WebP avant l'envoi. */
export function ImageUploader({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (list: FileList | null) => {
    if (!list) return;
    setError(null);
    setBusy(true);
    try {
      const room = MAX_PHOTOS - files.length;
      const chosen = Array.from(list).slice(0, room);
      const prepared = await Promise.all(chosen.map((f) => prepareImage(f)));
      onChange([...files, ...prepared]);
      if (list.length > room) setError(`Maximum ${MAX_PHOTOS} photos : les photos en trop ont été ignorées.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div>
      <label className="label">Photos ({files.length}/{MAX_PHOTOS})</label>
      <div className="mt-2 flex flex-wrap gap-3">
        {files.map((f, i) => (
          <div key={f.name + i} className="relative h-24 w-24 overflow-hidden rounded-xl border border-agri-line">
            <img src={URL.createObjectURL(f)} alt={`Aperçu ${i + 1}`} className="h-full w-full object-cover" />
            <button type="button" aria-label="Retirer la photo" onClick={() => onChange(files.filter((_, j) => j !== i))}
              className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-agri-ink"><X size={14} /></button>
            <span className="absolute bottom-0 w-full bg-black/55 text-center text-[10px] text-white">{Math.round(f.size / 1024)} Ko</span>
          </div>
        ))}
        {files.length < MAX_PHOTOS && (
          <button type="button" disabled={busy} onClick={() => input.current?.click()}
            className="grid h-24 w-24 place-items-center rounded-xl border border-dashed border-agri-line text-xs text-agri-muted hover:bg-agri-light">
            <span className="flex flex-col items-center gap-1"><ImagePlus size={20} />{busy ? "…" : "Ajouter"}</span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => pick(e.target.files)} />
      <p className="muted mt-2">Les photos sont réduites automatiquement (format WebP) pour rester légères.</p>
      {error && <p className="mt-1 text-xs text-red-700" role="alert">{error}</p>}
    </div>
  );
}
