import { type CSSProperties, useMemo } from "react";
import type { ResolvedFace } from "@edv4h/croupier-box";
import { renderFaceSvg } from "@edv4h/croupier-box-render";
import { placeholderAsset } from "./placeholder-assets.js";

interface PartFaceProps {
  face: ResolvedFace;
  /** 出力の幅(px)。高さは型の縦横比で決まる。 */
  width: number;
  style?: CSSProperties;
  title?: string;
}

/** croupier-box-render が作った SVG をそのまま置く。 */
export function PartFace({ face, width, style, title }: PartFaceProps) {
  const svg = useMemo(
    () => renderFaceSvg(face, { width, resolveAsset: placeholderAsset, idPrefix: "box-demo" }),
    [face, width],
  );
  return (
    <div
      title={title}
      style={{ width, lineHeight: 0, flexShrink: 0, filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.35))", ...style }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
