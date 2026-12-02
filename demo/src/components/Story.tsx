import React, { useState } from "react";
import { HexColorInput } from "../../../src";
import { AnyColor, ColorGamut } from "../../../src/types";
import { EventStats, useEventStats } from "../hooks/useEventStats";
import { StoryDef } from "../stories";
import { formatColor } from "../utils/colorValue";
import { Mount, MountKind } from "./Mount";
import { Segmented } from "./Segmented";
import { ValueField } from "./ValueField";

const GAMUTS: [ColorGamut, string][] = [
  ["srgb", "sRGB"],
  ["p3", "P3"],
];

const MOUNTS: [MountKind, string][] = [
  ["inline", "inline"],
  ["iframe", "iframe"],
  ["shadow", "shadow DOM"],
];

const EventCount = ({ stats, testId }: { stats: EventStats; testId: string }) => (
  <React.Fragment>
    <output data-testid={testId}>×{stats.count}</output> <code>{formatColor(stats.last)}</code>
  </React.Fragment>
);

export const Story = ({ story }: { story: StoryDef }): JSX.Element => {
  const { Picker, initialColor, hexInput } = story;

  const [color, setColor] = useState<AnyColor>(initialColor);
  const [gamut, setGamut] = useState<ColorGamut>("srgb");
  const [mount, setMount] = useState<MountKind>("inline");
  const [changes, recordChange, resetChanges] = useEventStats();
  const [ends, recordEnd, resetEnds] = useEventStats();

  const handleChange = (newColor: AnyColor) => {
    setColor(newColor);
    recordChange(newColor);
  };

  const reset = () => {
    setColor(initialColor);
    setGamut("srgb");
    resetChanges();
    resetEnds();
  };

  return (
    <section className="story">
      <h1>{story.title}</h1>

      <div className="story-preview">
        <Mount kind={mount}>
          <Picker
            color={color}
            onChange={handleChange}
            onChangeEnd={recordEnd}
            {...(story.gamut ? { gamut } : {})}
          />
          {hexInput && (
            // `setColor`, not `handleChange`: the counters are the picker's events only
            <HexColorInput
              aria-label="HEX input"
              color={color as string}
              onChange={setColor}
              prefixed
              alpha={hexInput.alpha}
            />
          )}
        </Mount>
      </div>

      <dl className="story-controls">
        <dt>Value</dt>
        <dd>
          <ValueField color={color} sample={initialColor} onChange={setColor} />
        </dd>

        {story.gamut && (
          <React.Fragment>
            <dt>Gamut</dt>
            <dd>
              <Segmented label="Gamut" value={gamut} options={GAMUTS} onChange={setGamut} />
            </dd>
          </React.Fragment>
        )}

        <dt>Mount</dt>
        <dd>
          <Segmented label="Mount" value={mount} options={MOUNTS} onChange={setMount} />
        </dd>

        <dt>onChange</dt>
        <dd>
          <EventCount stats={changes} testId="changes" />
        </dd>

        <dt>onChangeEnd</dt>
        <dd>
          <EventCount stats={ends} testId="ends" />
        </dd>
      </dl>

      <button className="reset" onClick={reset}>
        Reset
      </button>
    </section>
  );
};
