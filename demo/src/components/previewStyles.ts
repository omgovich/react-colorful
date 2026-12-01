// The layout of a story's preview. It is rendered as a <style> inside the preview itself, so the
// iframe and shadow DOM mounts get it too: the page's own styles do not reach in there.
// `.compact` is set from the page's viewport (see `useCompact`), not by a media query, because
// inside an iframe a media query would measure the iframe instead of the screen.
export const previewStyles = `
.preview {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  font: 14px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
}
.gamuts {
  display: flex;
  gap: 24px;
  text-align: center;
  color: #6e7781;
}
.preview.compact {
  align-items: stretch;
}
/* A full-width picker is easier to drag with a finger */
.preview.compact > .react-colorful,
.preview.compact .gamuts .react-colorful {
  width: 100%;
  height: min(72vw, 360px);
}
.preview.compact .gamuts {
  flex-direction: column;
  gap: 16px;
}
`;
