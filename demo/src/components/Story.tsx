import React, { useEffect, useRef, useState } from "react";
import Frame from "react-frame-component";
import { HexColorInput } from "../../../src";
import { AnyColor, ColorGamut } from "../../../src/types";
import { StoryDef } from "../stories";
import { previewStyles } from "./previewStyles";
import { ShadowDom } from "./ShadowDom";

type Mount = "inline" | "iframe" | "shadow";

interface EventStats {
  count: number;
  last?: AnyColor;
}

const NO_EVENTS: EventStats = { count: 0 };

const format = (color: AnyColor | undefined) =>
  color === undefined ? "" : typeof color === "string" ? color : JSON.stringify(color);

// Typed JSON is applied only when it has the story's own keys, each holding a finite number:
// `{"x": 1}`, `[1, 2]` or `{"r": "-", …}` would push the picker into a NaN state (or crash it)
// that looks like a library bug
// JSON.stringify, not join(): a key like "b,g,r" must not pass for the keys b, g and r
const keysOf = (value: Record<string, unknown>) => JSON.stringify(Object.keys(value).sort());
const isSameShape = (value: unknown, sample: AnyColor) =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  keysOf(value as Record<string, unknown>) ===
    keysOf((sample as unknown) as Record<string, unknown>) &&
  Object.values(value).every((channel) => typeof channel === "number" && isFinite(channel));

// Keep in sync with the phone media query in index.html
const COMPACT_QUERY = "(max-width: 640px)";

const useCompact = () => {
  const [compact, setCompact] = useState(() => window.matchMedia(COMPACT_QUERY).matches);
  useEffect(() => {
    const query = window.matchMedia(COMPACT_QUERY);
    const handleChange = () => setCompact(query.matches);
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);
  return compact;
};

interface PreviewProps {
  compact: boolean;
  onHeight?: (height: number) => void;
  children: React.ReactNode;
}

// The preview root carries its own layout styles, so they work in every mount
const Preview = ({ compact, onHeight, children }: PreviewProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    const view = element?.ownerDocument.defaultView as (Window & typeof globalThis) | null;
    if (!element || !view || !onHeight) return;
    // The iframe's own ResizeObserver: the element lives in the frame's document
    const observer = new view.ResizeObserver(() => onHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [onHeight]);

  return (
    <div ref={ref} className={compact ? "preview compact" : "preview"}>
      <style>{previewStyles}</style>
      {children}
    </div>
  );
};

const FRAME_DOCUMENT =
  '<!DOCTYPE html><html><head></head><body style="margin:0"><div></div></body></html>';

const Wrapper = ({ mount, children }: { mount: Mount; children: React.ReactNode }) => {
  const compact = useCompact();
  // The iframe grows with its content instead of cutting it off
  const [frameHeight, setFrameHeight] = useState(260);

  if (mount === "iframe") {
    return (
      <Frame
        initialContent={FRAME_DOCUMENT}
        // 2px: the border, since the page sets `box-sizing: border-box`
        style={{ width: 460, maxWidth: "100%", height: frameHeight + 2, border: "1px dashed" }}
      >
        <Preview compact={compact} onHeight={setFrameHeight}>
          {children}
        </Preview>
      </Frame>
    );
  }
  const preview = <Preview compact={compact}>{children}</Preview>;
  return mount === "shadow" ? <ShadowDom>{preview}</ShadowDom> : preview;
};

// Radio buttons drawn as a segmented control: big targets for a finger
function Segmented<T extends string>(props: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}): JSX.Element {
  const { label, value, options, onChange } = props;
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map(([option, text]) => (
        <label key={option} className={option === value ? "active" : undefined}>
          <input
            type="radio"
            name={label}
            checked={option === value}
            onChange={() => onChange(option)}
          />
          {text}
        </label>
      ))}
    </div>
  );
}

export const Story = ({ story }: { story: StoryDef }): JSX.Element => {
  const { Picker, initialColor } = story;
  const isObject = typeof initialColor !== "string";

  const [color, setColor] = useState<AnyColor>(initialColor);
  const [gamut, setGamut] = useState<ColorGamut>("srgb");
  const [mount, setMount] = useState<Mount>("inline");
  const [changes, setChanges] = useState<EventStats>(NO_EVENTS);
  const [ends, setEnds] = useState<EventStats>(NO_EVENTS);
  // While the field is focused it shows what is being typed, not the picker's value
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  const handleChange = (newColor: AnyColor) => {
    setColor(newColor);
    setChanges((stats) => ({ count: stats.count + 1, last: newColor }));
  };

  const handleChangeEnd = (newColor: AnyColor) => {
    setEnds((stats) => ({ count: stats.count + 1, last: newColor }));
  };

  const handleInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const text = event.target.value;
    setDraft(text);
    if (!isObject) {
      setColor(text);
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      setInvalid(true);
      return;
    }
    const valid = isSameShape(parsed, initialColor);
    if (valid) setColor(parsed as AnyColor);
    setInvalid(!valid);
  };

  const reset = () => {
    setColor(initialColor);
    setGamut("srgb");
    setChanges(NO_EVENTS);
    setEnds(NO_EVENTS);
    setDraft(null);
    setInvalid(false);
  };

  return (
    <section className="story">
      <h1>{story.title}</h1>

      <div className="story-preview">
        <Wrapper mount={mount}>
          <Picker
            color={color}
            onChange={handleChange}
            onChangeEnd={handleChangeEnd}
            {...(story.gamut ? { gamut } : {})}
          />
          {story.hexInput && (
            // Not `handleChange`: the counters below are the picker's events only
            <HexColorInput
              color={color as string}
              onChange={setColor}
              prefixed
              alpha={story.id === "hex-alpha"}
            />
          )}
        </Wrapper>
      </div>

      <dl className="story-controls">
        <dt>Value</dt>
        <dd>
          <input
            className={invalid ? "invalid" : undefined}
            value={draft ?? format(color)}
            onChange={handleInput}
            onFocus={() => setDraft(format(color))}
            onBlur={() => {
              setDraft(null);
              setInvalid(false);
            }}
            spellCheck={false}
          />
        </dd>

        {story.gamut && (
          <React.Fragment>
            <dt>Gamut</dt>
            <dd>
              <Segmented
                label="Gamut"
                value={gamut}
                options={[
                  ["srgb", "sRGB"],
                  ["p3", "P3"],
                ]}
                onChange={setGamut}
              />
            </dd>
          </React.Fragment>
        )}

        <dt>Mount</dt>
        <dd>
          <Segmented
            label="Mount"
            value={mount}
            options={[
              ["inline", "inline"],
              ["iframe", "iframe"],
              ["shadow", "shadow DOM"],
            ]}
            onChange={setMount}
          />
        </dd>

        <dt>onChange</dt>
        <dd>
          <output data-testid="changes">×{changes.count}</output>{" "}
          <code>{format(changes.last)}</code>
        </dd>

        <dt>onChangeEnd</dt>
        <dd>
          <output data-testid="ends">×{ends.count}</output> <code>{format(ends.last)}</code>
        </dd>
      </dl>

      <button className="reset" onClick={reset}>
        Reset
      </button>
    </section>
  );
};
