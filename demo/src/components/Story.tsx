import React, { useState } from "react";
import Frame from "react-frame-component";
import { HexColorInput } from "../../../src";
import { AnyColor, ColorGamut } from "../../../src/types";
import { StoryDef } from "../stories";
import { ShadowDom } from "./ShadowDom";

type Mount = "inline" | "iframe" | "shadow";

interface EventStats {
  count: number;
  last?: AnyColor;
}

const NO_EVENTS: EventStats = { count: 0 };

const format = (color: AnyColor | undefined) =>
  color === undefined ? "" : typeof color === "string" ? color : JSON.stringify(color);

// Typed JSON is applied only when it has the story's own keys: `{"x": 1}` or `[1, 2]` would push
// the picker into a NaN state that looks like a library bug
const keysOf = (value: unknown) =>
  Object.keys(value as Record<string, unknown>)
    .sort()
    .join();
const isSameShape = (value: unknown, sample: AnyColor) =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  keysOf(value) === keysOf(sample);

const Wrapper = ({ mount, children }: { mount: Mount; children: React.ReactNode }) => {
  if (mount === "iframe") {
    return (
      <Frame style={{ width: 460, maxWidth: "100%", height: 260, border: "1px dashed #bbb" }}>
        <React.Fragment>{children}</React.Fragment>
      </Frame>
    );
  }
  if (mount === "shadow") return <ShadowDom>{children}</ShadowDom>;
  return <React.Fragment>{children}</React.Fragment>;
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
