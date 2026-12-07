import { useEffect, useState } from "react";
import { getGuidedClip } from "../services/guidedClipStore";

export function GuidedClipPlayer({ id, clip }: { id?: string; clip?: Blob }) {
  const [url, setUrl] = useState("");
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!id && !clip) return;
    let active = true;
    let objectUrl = "";
    Promise.resolve(clip ?? (id ? getGuidedClip(id) : undefined)).then((blob) => {
      if (!active) return;
      if (blob) {
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      } else {
        setMissing(true);
      }
    }).catch(() => {
      if (active) setMissing(true);
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, clip]);

  if (missing) return <p className="text-xs text-slate-600">This clip is available in the browser where it was recorded.</p>;
  return url ? <video controls playsInline preload="metadata" src={url} className="w-full max-w-md rounded-lg bg-slate-950" /> : null;
}
