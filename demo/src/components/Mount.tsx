import React, { useEffect, useRef, useState } from "react";
import Frame from "react-frame-component";
import { useMediaQuery } from "../hooks/useMediaQuery";
import previewStyles from "./preview.css?inline";
import { ShadowDom } from "./ShadowDom";

export type MountKind = "inline" | "iframe" | "shadow";

// The phone breakpoint; keep in sync with the media query in playground.css
const COMPACT_QUERY = "(max-width: 640px)";

const FRAME_DOCUMENT =
  '<!DOCTYPE html><html><head></head><body style="margin:0"><div></div></body></html>';

interface PreviewProps {
  framed?: boolean;
  onResize?: (height: number) => void;
  children: React.ReactNode;
}

/**
 * The root of a story's preview. It renders its own layout styles, because the page's styles do
 * not reach into an iframe or a shadow root. Phone mode comes from the page's viewport: inside an
 * iframe, a media query would measure the frame instead.
 */
const Preview = ({ framed, onResize, children }: PreviewProps) => {
  const compact = useMediaQuery(COMPACT_QUERY);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    const view = element?.ownerDocument.defaultView;
    if (!element || !view || !onResize) return;
    const observer = new view.ResizeObserver(() => onResize(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [onResize]);

  return (
    <div
      ref={ref}
      className={["preview", compact && "compact", framed && "framed"].filter(Boolean).join(" ")}
    >
      <style>{previewStyles}</style>
      {children}
    </div>
  );
};

/** An iframe that grows with its content instead of cutting it off */
const FrameMount = ({ children }: { children: React.ReactNode }) => {
  const [height, setHeight] = useState(260);
  return (
    <Frame
      initialContent={FRAME_DOCUMENT}
      // +2 for the border: the page sets `box-sizing: border-box`
      style={{ width: 460, maxWidth: "100%", height: height + 2, border: "1px dashed" }}
    >
      <Preview framed onResize={setHeight}>
        {children}
      </Preview>
    </Frame>
  );
};

/** Renders a story's picker inline, in an iframe or in a shadow root */
export const Mount = ({
  kind,
  children,
}: {
  kind: MountKind;
  children: React.ReactNode;
}): JSX.Element => {
  if (kind === "iframe") return <FrameMount>{children}</FrameMount>;
  const preview = <Preview>{children}</Preview>;
  return kind === "shadow" ? <ShadowDom>{preview}</ShadowDom> : preview;
};
