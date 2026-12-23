import React from "react";
import { render, cleanup, fireEvent, act } from "@testing-library/react";
import {
  HexColorInput,
  HexColorPicker,
  RgbColorPicker,
  RgbStringColorPicker,
  RgbaColorPicker,
  RgbaStringColorPicker,
  HslColorPicker,
  HslStringColorPicker,
  HslaColorPicker,
  HslaStringColorPicker,
  HsvColorPicker,
  HsvStringColorPicker,
  HsvaColorPicker,
  HsvaStringColorPicker,
  HexAlphaColorPicker,
} from "../src";
import { ColorPicker } from "../src/components/common/ColorPicker";
import { hexToHsva, hsvaToHex } from "../src/utils/convert";
import { equalHex } from "../src/utils/compare";

afterEach(cleanup);

// Fix to pass `pageX` and `pageY`
// See https://github.com/testing-library/react-testing-library/issues/268
class FakeMouseEvent extends MouseEvent {
  constructor(type, values = {}) {
    super(type, { buttons: 1, bubbles: true, ...values });
    // jsdom's `pageX` and `pageY` are getters: shadow them with own properties
    Object.defineProperties(this, {
      pageX: { value: values.pageX || 0 },
      pageY: { value: values.pageY || 0 },
    });
  }
}

// Mock `HTMLElement.getBoundingClientRect` to be able to read element sizes
// See https://github.com/jsdom/jsdom/issues/135#issuecomment-68191941
Object.defineProperties(HTMLElement.prototype, {
  getBoundingClientRect: {
    get: () => () => ({
      left: 5,
      top: 5,
      width: 100,
      height: 100,
    }),
  },
});

it("Renders proper color picker markup", () => {
  const result = render(<HexColorPicker color="#F00" />);

  expect(result.container.firstChild).toMatchSnapshot();
});

it("Renders proper alpha color picker markup", () => {
  const result = render(<RgbaStringColorPicker color="rgba(255, 0, 0, 0.5)" />);

  expect(result.container.firstChild).toMatchSnapshot();
});

it("Works with no props", () => {
  const result = render(<HexColorPicker />);

  expect(result.container.firstChild).toMatchSnapshot();
});

it("Accepts an additional `className`", () => {
  const result = render(<RgbColorPicker className="custom-picker" />);

  const hasClass = result.container.firstChild.classList.contains("custom-picker");
  expect(hasClass).toBe(true);
});

it("Doesn't trigger `onChange` after mounting", () => {
  const handleChange = vi.fn();
  render(<HexColorPicker color="#c62182" onChange={handleChange} />);

  expect(handleChange).not.toHaveReturned();
});

it("Doesn't trigger `onChange` after controlled rerender", () => {
  const handleChange = vi.fn();
  const { rerender } = render(<HexColorPicker color="#c62182" onChange={handleChange} />);

  rerender(<HexColorPicker color="#c72282" onChange={handleChange} />);

  expect(handleChange).not.toHaveReturned();
});

it("Doesn't call `onChange` when user changes a hue of a grayscale color", () => {
  const handleChange = vi.fn();
  const { container } = render(<HexColorPicker color="#000" onChange={handleChange} />);
  const hue = container.querySelector(".react-colorful__hue .react-colorful__interactive");

  fireEvent.touchStart(hue, { touches: [{ pageX: 0, pageY: 0 }] });
  fireEvent.touchMove(hue, { touches: [{ pageX: 100, pageY: 0 }] });

  expect(handleChange).not.toHaveBeenCalled();
});

it("Triggers `onChange` after a mouse interaction", async () => {
  const handleChange = vi.fn();
  const result = render(<RgbaColorPicker onChange={handleChange} />);
  const saturation = result.container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );

  fireEvent(saturation, new FakeMouseEvent("mousedown", { pageX: 0, pageY: 0 }));
  fireEvent(saturation, new FakeMouseEvent("mousemove", { pageX: 10, pageY: 10 }));

  expect(handleChange).toHaveReturned();
});

it.each([
  ["saturation", 1, 4],
  ["saturation", 2, 2],
  ["hue", 1, 4],
  ["hue", 2, 2],
  ["alpha", 1, 4],
  ["alpha", 2, 2],
])("Ignores mouse button %s/%s when starting an interaction", (control, button, buttons) => {
  const handleChange = vi.fn();
  const handleChangeEnd = vi.fn();
  const { container } = render(
    <RgbaColorPicker
      color={{ r: 255, g: 0, b: 0, a: 1 }}
      onChange={handleChange}
      onChangeEnd={handleChangeEnd}
    />
  );
  const slider = container.querySelector(
    `.react-colorful__${control} .react-colorful__interactive`
  );
  const event = new FakeMouseEvent("mousedown", {
    button,
    buttons,
    pageX: 55,
    pageY: 55,
    cancelable: true,
  });

  fireEvent(slider, event);
  fireEvent(window, new FakeMouseEvent("mousemove", { buttons, pageX: 80, pageY: 80 }));
  fireEvent(window, new FakeMouseEvent("mouseup", { button, buttons: 0 }));

  expect(handleChange).not.toHaveBeenCalled();
  expect(handleChangeEnd).not.toHaveBeenCalled();
  expect(event.defaultPrevented).toBe(false);
  expect(document.activeElement).not.toBe(slider);

  // Ignoring another button must not disable the next primary-button interaction.
  fireEvent(slider, new FakeMouseEvent("mousedown", { pageX: 55, pageY: 55 }));
  fireEvent(window, new FakeMouseEvent("mouseup", { buttons: 0 }));
  expect(handleChange).toHaveBeenCalledTimes(1);
  expect(handleChangeEnd).toHaveBeenCalledTimes(1);
});

it("Triggers `onChangeEnd` after a mouse interaction", async () => {
  const handleChangeEnd = vi.fn((rgba) => rgba);
  const result = render(<RgbaColorPicker onChangeEnd={handleChangeEnd} />);
  const saturation = result.container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );

  fireEvent(saturation, new FakeMouseEvent("mousedown", { pageX: 0, pageY: 0 }));
  fireEvent(saturation, new FakeMouseEvent("mousemove", { pageX: 10, pageY: 10 }));

  expect(handleChangeEnd).not.toHaveReturned();

  fireEvent(document, new FakeMouseEvent("mouseup"));

  expect(handleChangeEnd).toHaveReturnedTimes(1);
});

it("Triggers `onChangeEnd` after a touch interaction", async () => {
  const handleChangeEnd = vi.fn((hsv) => hsv);
  const initialValue = { h: 0, s: 100, v: 100 };
  const result = render(<HsvColorPicker color={initialValue} onChangeEnd={handleChangeEnd} />);
  const hue = result.container.querySelector(".react-colorful__hue .react-colorful__interactive");

  fireEvent.touchStart(hue, { touches: [{ pageX: 0, pageY: 0, bubbles: true }] });
  fireEvent.touchMove(hue, { touches: [{ pageX: 55, pageY: 0, bubbles: true }] });

  expect(handleChangeEnd).not.toHaveReturned();

  fireEvent.touchEnd(hue, { touches: [] });

  expect(handleChangeEnd).toHaveReturnedWith({ h: 180, s: 100, v: 100 });
});

it.each(["touchEnd", "touchCancel"])(
  "Keeps moving the picker when another finger fires %s",
  (endEvent) => {
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();
    const { container } = render(
      <HsvColorPicker
        color={{ h: 0, s: 100, v: 100 }}
        onChange={onChange}
        onChangeEnd={onChangeEnd}
      />
    );
    const hue = container.querySelector(".react-colorful__hue .react-colorful__interactive");
    const activeTouch = { identifier: 1, pageX: 15, pageY: 0 };
    const otherTouch = { identifier: 2, pageX: 90, pageY: 0 };

    fireEvent.touchStart(hue, { touches: [activeTouch], changedTouches: [activeTouch] });
    fireEvent.touchStart(document.body, {
      touches: [activeTouch, otherTouch],
      changedTouches: [otherTouch],
    });
    fireEvent[endEvent](document.body, { touches: [activeTouch], changedTouches: [otherTouch] });

    expect(onChangeEnd).not.toHaveBeenCalled();
    const movedTouch = { ...activeTouch, pageX: 55 };
    fireEvent.touchMove(hue, { touches: [movedTouch], changedTouches: [movedTouch] });
    expect(onChange).toHaveBeenLastCalledWith({ h: 180, s: 100, v: 100 });

    const remainingTouch = { identifier: 3, pageX: 90, pageY: 0 };
    fireEvent.touchStart(document.body, {
      touches: [movedTouch, remainingTouch],
      changedTouches: [remainingTouch],
    });
    fireEvent[endEvent](hue, { touches: [remainingTouch], changedTouches: [movedTouch] });
    expect(onChangeEnd).toHaveBeenCalledTimes(1);
    expect(onChangeEnd).toHaveBeenLastCalledWith({ h: 180, s: 100, v: 100 });
    fireEvent.touchMove(document.body, {
      touches: [remainingTouch],
      changedTouches: [remainingTouch],
    });
    expect(onChange).toHaveBeenCalledTimes(2);
  }
);

it("Triggers `onChangeEnd` after a keyboard interaction", async () => {
  const handleChangeEnd = vi.fn((hex) => hex);
  const initialValue = "#ff0000";
  const result = render(<HexColorPicker color={initialValue} onChangeEnd={handleChangeEnd} />);
  const hue = result.container.querySelector(".react-colorful__hue .react-colorful__interactive");

  hue.focus();
  const node = document.activeElement || document.body;
  fireEvent.keyDown(node, { keyCode: 39 });

  expect(handleChangeEnd).not.toHaveReturned();

  fireEvent.keyUp(node, { keyCode: 39 });

  expect(handleChangeEnd).toHaveReturnedTimes(1);
});

it("Doesn't trigger `onChangeEnd` if the color didn't change", async () => {
  const handleChange = vi.fn();
  const handleChangeEnd = vi.fn();
  // White is at saturation's top-left corner (s=0, v=100)
  const result = render(
    <HexColorPicker color="#ffffff" onChange={handleChange} onChangeEnd={handleChangeEnd} />
  );
  const saturation = result.container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );

  // Click at top-left corner where white already is — no color change
  fireEvent(saturation, new FakeMouseEvent("mousedown", { pageX: 0, pageY: 0 }));
  fireEvent(document, new FakeMouseEvent("mouseup"));

  expect(handleChange).not.toHaveReturned();
  expect(handleChangeEnd).not.toHaveReturned();
});

it("Triggers `onChangeEnd` when the pointer is released outside of the window", async () => {
  const handleChangeEnd = vi.fn();
  const result = render(<RgbaColorPicker onChangeEnd={handleChangeEnd} />);
  const saturation = result.container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );

  fireEvent(saturation, new FakeMouseEvent("mousedown", { pageX: 20, pageY: 10 }));
  fireEvent(saturation, new FakeMouseEvent("mousemove", { pageX: 10, pageY: 10 }));

  expect(handleChangeEnd).not.toHaveReturned();

  // Pointer comes back with no button pressed — simulates release outside window
  fireEvent(saturation, new FakeMouseEvent("mousemove", { pageX: 1, pageY: 50, buttons: 0 }));

  expect(handleChangeEnd).toHaveReturnedTimes(1);
});

it("Sends the last move's color to `onChangeEnd` when released before the move renders", async () => {
  const handleChange = vi.fn((hex) => hex);
  const handleChangeEnd = vi.fn((hex) => hex);
  const result = render(
    <HexColorPicker color="#ffffff" onChange={handleChange} onChangeEnd={handleChangeEnd} />
  );
  const saturation = result.container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );

  fireEvent(saturation, new FakeMouseEvent("mousedown", { pageX: 55, pageY: 55 }));

  // Browsers deliver a move made just before the release back to back with it, so React
  // hasn't rendered the move when `mouseup` fires
  act(() => {
    window.dispatchEvent(new FakeMouseEvent("mousemove", { pageX: 0, pageY: 200 }));
    window.dispatchEvent(new FakeMouseEvent("mouseup", { buttons: 0 }));
  });

  expect(handleChangeEnd).toHaveReturnedTimes(1);
  expect(handleChangeEnd).toHaveReturnedWith("#000000");
  expect(handleChange).toHaveReturnedTimes(2);
  expect(handleChange).toHaveLastReturnedWith("#000000");
});

it("Doesn't trigger `onChangeEnd` if the color prop was updated mid-drag", async () => {
  const handleChange = vi.fn();
  const handleChangeEnd = vi.fn();
  const { container, rerender } = render(
    <RgbaColorPicker onChangeEnd={handleChangeEnd} onChange={handleChange} />
  );
  const saturation = container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );

  // Start drag — isDirty becomes true
  fireEvent(saturation, new FakeMouseEvent("mousedown", { pageX: 0, pageY: 0 }));
  fireEvent(saturation, new FakeMouseEvent("mousemove", { pageX: 10, pageY: 10 }));

  expect(handleChange).toHaveReturned();

  // Parent overrides color mid-drag — resets isDirty
  rerender(
    <RgbaColorPicker
      color={{ r: 0, g: 255, b: 0, a: 1 }}
      onChangeEnd={handleChangeEnd}
      onChange={handleChange}
    />
  );

  // Release mouse — onChangeEnd should NOT fire since parent took over
  fireEvent(document, new FakeMouseEvent("mouseup"));

  expect(handleChangeEnd).not.toHaveReturned();
});

// Runs real events outside `act`, which would run the effects at once: in a browser Preact runs a
// plain effect late, and #176 only shows then. React only needs to be told not to expect `act`
const withoutAct = async (run) => {
  const actEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = false;
  try {
    await run();
  } finally {
    globalThis.IS_REACT_ACT_ENVIRONMENT = actEnvironment;
  }
};

// https://github.com/omgovich/react-colorful/issues/176
it("Keeps the hue when the parent re-renders after the next move", async () => {
  const Parent = () => {
    const [color, setColor] = React.useState("#2a9fd6");
    return <HexColorPicker color={color} onChange={setColor} />;
  };
  const { container } = render(<Parent />);
  const saturation = container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );
  const huePointer = container.querySelector(".react-colorful__hue-pointer");
  const hue = huePointer.style.left;
  const tick = () => new Promise((resolve) => setTimeout(resolve));

  // Drag along the bottom edge, through black, which has no hue
  await withoutAct(async () => {
    saturation.dispatchEvent(new FakeMouseEvent("mousedown", { pageX: 85, pageY: 105 }));
    await tick();
    for (const pageY of [99, 105, 98, 104]) {
      window.dispatchEvent(new FakeMouseEvent("mousemove", { pageX: 85, pageY }));
      await tick();
    }
    window.dispatchEvent(new FakeMouseEvent("mouseup"));
    await new Promise((resolve) => setTimeout(resolve, 150));
  });

  expect(huePointer.style.left).toBe(hue);
});

it("Keeps the hue when the parent updates from `onChangeEnd` and the user presses again", async () => {
  const handleChangeEnd = vi.fn();
  const Parent = () => {
    const [color, setColor] = React.useState("#2a9fd6");
    const handleEnd = (newColor) => {
      handleChangeEnd(newColor);
      setColor(newColor);
    };
    return <HexColorPicker color={color} onChangeEnd={handleEnd} />;
  };
  const { container } = render(<Parent />);
  const saturation = container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );
  const huePointer = container.querySelector(".react-colorful__hue-pointer");
  const hue = huePointer.style.left;
  const tick = () => new Promise((resolve) => setTimeout(resolve));

  await withoutAct(async () => {
    saturation.dispatchEvent(new FakeMouseEvent("mousedown", { pageX: 85, pageY: 105 }));
    await tick();
    window.dispatchEvent(new FakeMouseEvent("mouseup"));
    // The parent renders the black it got; the next press comes before a plain effect would run
    await Promise.resolve();
    saturation.dispatchEvent(new FakeMouseEvent("mousedown", { pageX: 85, pageY: 99 }));
    await new Promise((resolve) => setTimeout(resolve, 150));
    window.dispatchEvent(new FakeMouseEvent("mouseup"));
    await tick();
  });

  expect(huePointer.style.left).toBe(hue);
  expect(handleChangeEnd.mock.calls).toEqual([["#000000"], ["#030b0f"]]);
});

it("Shows a color the parent sets mid-drag, even one the picker sent before", () => {
  const handleChangeEnd = vi.fn();
  const sent = [];
  const handleChange = (hex) => sent.push(hex);
  const { container, rerender } = render(
    <HexColorPicker color="#ff0000" onChange={handleChange} onChangeEnd={handleChangeEnd} />
  );
  const saturation = container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );
  const pointer = container.querySelector(".react-colorful__saturation-pointer");

  fireEvent(saturation, new FakeMouseEvent("mousedown", { pageX: 55, pageY: 55 }));
  fireEvent(saturation, new FakeMouseEvent("mousemove", { pageX: 25, pageY: 25 }));
  expect(sent).toEqual(["#804040", "#cca3a3"]);

  // The parent goes back to the first color, as a throttle or an undo can
  rerender(
    <HexColorPicker color="#804040" onChange={handleChange} onChangeEnd={handleChangeEnd} />
  );
  expect(pointer.style.left).toBe("50%");

  fireEvent(document, new FakeMouseEvent("mouseup"));
  expect(handleChangeEnd).not.toHaveBeenCalled();
});

it("Triggers `onChange` after a touch interaction", async () => {
  const handleChange = vi.fn((hsv) => hsv);
  const initialValue = { h: 0, s: 100, v: 100 };
  const result = render(<HsvColorPicker color={initialValue} onChange={handleChange} />);
  const hue = result.container.querySelector(".react-colorful__hue .react-colorful__interactive");

  fireEvent.touchStart(hue, { touches: [{ pageX: 0, pageY: 0, bubbles: true }] });
  fireEvent.touchMove(hue, { touches: [{ pageX: 55, pageY: 0, bubbles: true }] });

  expect(handleChange).toHaveReturnedWith({ h: 180, s: 100, v: 100 });
});

it("Supports multitouch", async () => {
  const handleChange = vi.fn((hsva) => hsva);
  const initialValue = { h: 0, s: 100, v: 100, a: 0 };
  const result = render(<HsvaColorPicker color={initialValue} onChange={handleChange} />);
  const hue = result.container.querySelector(".react-colorful__hue .react-colorful__interactive");
  const alpha = result.container.querySelector(
    ".react-colorful__alpha .react-colorful__interactive"
  );

  const firstFingerBefore = { pageX: 0, pageY: 0, identifier: 0, bubbles: true };
  const firstFingerAfter = { pageX: 55, pageY: 0, identifier: 0, bubbles: true };

  const secondFingerBefore = { pageX: 0, pageY: 0, identifier: 1, bubbles: true };
  const secondFingerAfter = { pageX: 200, pageY: 0, identifier: 1, bubbles: true };

  const extraTouch = { pageX: 10, pageY: 10, identifier: 2, bubbles: true };

  fireEvent.touchStart(hue, {
    changedTouches: [firstFingerBefore],
    touches: [firstFingerBefore],
  });

  fireEvent.touchStart(alpha, {
    changedTouches: [secondFingerBefore],
    touches: [firstFingerBefore, secondFingerBefore],
  });

  fireEvent.touchMove(hue, { touches: [firstFingerAfter, secondFingerAfter] });
  fireEvent.touchMove(alpha, { touches: [extraTouch] }); // test touch fallback
  fireEvent.touchMove(alpha, { touches: [firstFingerAfter, secondFingerAfter] });

  expect(handleChange).toHaveReturnedWith({ h: 180, s: 100, v: 100, a: 1 });
});

it("Pointer doesn't follow the mouse if it was released outside of the document bounds", async () => {
  const handleChange = vi.fn();
  const result = render(<RgbaColorPicker onChange={handleChange} />);
  const saturation = result.container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );

  // User presses and moves the cursor inside the window
  fireEvent(saturation, new FakeMouseEvent("mousedown", { pageX: 20, pageY: 10 })); // 1
  fireEvent(saturation, new FakeMouseEvent("mousemove", { pageX: 10, pageY: 10 })); // 2
  // User releases the mouse button outside of the document bounds with no `mouseup` event fired
  // User moves the cursor back to the document with no button pressed
  fireEvent(saturation, new FakeMouseEvent("mousemove", { pageX: 1, pageY: 50, buttons: 0 })); // 3

  expect(handleChange).toHaveReturnedTimes(2); // the last `mousemove` has to be ignored
});

it("Changes alpha channel value after an interaction", async () => {
  const handleChange = vi.fn((hsla) => hsla);
  const initialValue = { h: 100, s: 0, l: 0, a: 0 };

  const result = render(<HslaColorPicker color={initialValue} onChange={handleChange} />);
  const alpha = result.container.querySelector(
    ".react-colorful__alpha .react-colorful__interactive"
  );

  fireEvent(alpha, new FakeMouseEvent("mousedown", { pageX: 0, pageY: 0 }));
  fireEvent(alpha, new FakeMouseEvent("mousemove", { pageX: 105, pageY: 0 }));

  expect(handleChange).toHaveReturnedWith({ h: 100, s: 0, l: 0, a: 1 });
});

it("Doesn't change RGB channels when only alpha is changed", async () => {
  const handleChange = vi.fn((rgba) => rgba);
  const initialValue = { r: 200, g: 120, b: 35, a: 0.5 };

  const result = render(<RgbaColorPicker color={initialValue} onChange={handleChange} />);
  const alpha = result.container.querySelector(
    ".react-colorful__alpha .react-colorful__interactive"
  );

  fireEvent(alpha, new FakeMouseEvent("mousedown", { pageX: 0, pageY: 0 }));
  fireEvent(alpha, new FakeMouseEvent("mousemove", { pageX: 105, pageY: 0 }));

  expect(handleChange).toHaveLastReturnedWith({ r: 200, g: 120, b: 35, a: 1 });
});

it("Doesn't change RGB string channels when only alpha is changed", async () => {
  const handleChange = vi.fn((rgbaString) => rgbaString);

  const result = render(
    <RgbaStringColorPicker color="rgba(200, 120, 35, 1)" onChange={handleChange} />
  );
  const alpha = result.container.querySelector(
    ".react-colorful__alpha .react-colorful__interactive"
  );

  fireEvent(alpha, new FakeMouseEvent("mousedown", { pageX: 55, pageY: 0 }));

  expect(handleChange).toHaveLastReturnedWith("rgba(200, 120, 35, 0.5)");
});

it("Doesn't change HEX color channels when only alpha is changed", async () => {
  const handleChange = vi.fn((hex) => hex);

  const result = render(<HexAlphaColorPicker color="#c87823" onChange={handleChange} />);
  const alpha = result.container.querySelector(
    ".react-colorful__alpha .react-colorful__interactive"
  );

  fireEvent(alpha, new FakeMouseEvent("mousedown", { pageX: 55, pageY: 0 }));

  expect(handleChange).toHaveLastReturnedWith("#c8782380");
});

it("Doesn't change the alpha of a HEX color when only hue is changed", async () => {
  const handleChange = vi.fn((hex) => hex);

  const result = render(<HexAlphaColorPicker color="#c8782381" onChange={handleChange} />);
  const hue = result.container.querySelector(".react-colorful__hue .react-colorful__interactive");

  fireEvent(hue, new FakeMouseEvent("mousedown", { pageX: 55, pageY: 0 }));

  expect(handleChange).toHaveLastReturnedWith("#23c8c881");
});

it("Keeps a HEX opaque when the alpha slider is moved to the last byte with the keyboard", async () => {
  const handleChange = vi.fn((hex) => hex);

  const result = render(<HexAlphaColorPicker color="#3366ccf2" onChange={handleChange} />);
  const alpha = result.container.querySelector(
    ".react-colorful__alpha .react-colorful__interactive"
  );

  fireEvent.keyDown(alpha, { keyCode: 39 });

  expect(handleChange).toHaveLastReturnedWith("#3366cc");
});

it("Doesn't let float noise change the alpha byte after ten keyboard steps", async () => {
  const handleChange = vi.fn((hex) => hex);

  const result = render(<HexAlphaColorPicker color="#11223300" onChange={handleChange} />);
  const alpha = result.container.querySelector(
    ".react-colorful__alpha .react-colorful__interactive"
  );

  for (let i = 0; i < 10; i++) {
    fireEvent.keyDown(alpha, { keyCode: 39 });
  }

  expect(handleChange).toHaveLastReturnedWith("#11223380");
});

it("Uses #rrggbbaa format if alpha channel value is less than 1", async () => {
  const handleChange = vi.fn((hex) => hex);
  const result = render(<HexAlphaColorPicker color="#112233" onChange={handleChange} />);
  const alpha = result.container.querySelector(
    ".react-colorful__alpha .react-colorful__interactive"
  );

  fireEvent(alpha, new FakeMouseEvent("mousedown", { pageX: 100, pageY: 0 }));
  fireEvent(alpha, new FakeMouseEvent("mousemove", { pageX: 0, pageY: 0 }));

  expect(handleChange).toHaveReturnedWith("#11223300");
});

// Fast clicks on mobile devices
// See https://github.com/omgovich/react-colorful/issues/55
it("Doesn't react on mouse events after a touch interaction", () => {
  const handleChange = vi.fn((hslString) => hslString);
  const result = render(<HslStringColorPicker color="hsl(100, 0%, 0%)" onChange={handleChange} />);
  const hue = result.container.querySelector(".react-colorful__hue .react-colorful__interactive");

  fireEvent.touchStart(hue, { touches: [{ pageX: 0, pageY: 0, bubbles: true }] }); // 1
  fireEvent.touchMove(hue, { touches: [{ pageX: 55, pageY: 0, bubbles: true }] }); // 2

  // Should be skipped
  fireEvent(hue, new FakeMouseEvent("mousedown", { pageX: 35, pageY: 0 })); // 3
  fireEvent(hue, new FakeMouseEvent("mousemove", { pageX: 105, pageY: 0 })); // 4

  expect(handleChange).toHaveReturnedTimes(2);
  expect(handleChange).toHaveReturnedWith("hsl(180, 0%, 0%)");
});

it("Captures arrow keys only", async () => {
  const handleChange = vi.fn((hex) => hex);
  const initialValue = "hsv(180, 90%, 90%)";

  const result = render(<HsvStringColorPicker color={initialValue} onChange={handleChange} />);
  const saturation = result.container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );

  saturation.focus();
  const node = document.activeElement || document.body;

  fireEvent.keyDown(node, { keyCode: 36 }); // should be ignored
  fireEvent.keyDown(node, { keyCode: 37 }); // left
  fireEvent.keyDown(node, { keyCode: 40 }); // bottom

  expect(handleChange).toHaveReturnedTimes(2);
  expect(handleChange).toHaveReturnedWith("hsv(180, 85%, 85%)");

  fireEvent.keyDown(node, { keyCode: 38 }); // top
  fireEvent.keyDown(node, { keyCode: 39 }); // right
  fireEvent.keyDown(node, { keyCode: 41 }); // should be ignored

  expect(handleChange).toHaveReturnedTimes(4);
  expect(handleChange).toHaveReturnedWith(initialValue);
});

it("Changes saturation with arrow keys", async () => {
  const handleChange = vi.fn();
  const initialValue = { r: 80, g: 100, b: 120 };

  const result = render(<RgbColorPicker color={initialValue} onChange={handleChange} />);
  const hue = result.container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );

  hue.focus();
  const node = document.activeElement || document.body;
  fireEvent.keyDown(node, { keyCode: 39 });
  fireEvent.keyDown(node, { keyCode: 40 });

  expect(handleChange).toHaveReturnedTimes(2);
});

it("Changes hue with arrow keys", async () => {
  const handleChange = vi.fn();
  const initialValue = { h: 180, s: 0, l: 50, a: 1 };

  const result = render(<HslColorPicker color={initialValue} onChange={handleChange} />);
  const hue = result.container.querySelector(".react-colorful__hue .react-colorful__interactive");

  hue.focus();
  const node = document.activeElement || document.body;
  fireEvent.keyDown(node, { keyCode: 39 }); // left

  expect(handleChange).toHaveReturnedTimes(1);
});

it("Changes alpha with arrow keys", async () => {
  const handleChange = vi.fn();
  const initialValue = { h: 180, s: 0, v: 50, a: 0.5 };

  const result = render(<HsvaColorPicker color={initialValue} onChange={handleChange} />);
  const alpha = result.container.querySelector(
    ".react-colorful__alpha .react-colorful__interactive"
  );

  alpha.focus();
  const node = document.activeElement || document.body;
  fireEvent.keyDown(node, { keyCode: 39 }); // right

  expect(handleChange).toHaveReturnedTimes(1);
});

it("Ignores keyboard commands if the pointer is already on a saturation edge", async () => {
  const handleChange = vi.fn();

  // Place pointer to the left-top corner of the saturation area
  const initialValue = "hsla(200, 0%, 100%, 1)";
  const result = render(<HslaStringColorPicker color={initialValue} onChange={handleChange} />);
  const saturation = result.container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );

  saturation.focus();
  const node = document.activeElement || document.body;

  fireEvent.keyDown(node, { keyCode: 38 }); // top
  fireEvent.keyDown(node, { keyCode: 37 }); // left

  expect(handleChange).toHaveReturnedTimes(0);
});

it("Ignores keyboard commands if the pointer is already on a alpha edge", async () => {
  const handleChange = vi.fn();

  // Place pointer to the right side of the alpha area
  const initialValue = "hsva(0, 0%, 0%, 1)";
  const result = render(<HsvaStringColorPicker color={initialValue} onChange={handleChange} />);
  const saturation = result.container.querySelector(
    ".react-colorful__alpha .react-colorful__interactive"
  );

  saturation.focus();
  const node = document.activeElement || document.body;

  fireEvent.keyDown(node, { keyCode: 39 }); // right

  expect(handleChange).toHaveReturnedTimes(0);
});

it("Sets proper ARIA value attributes", async () => {
  const handleChange = vi.fn();
  const result = render(<RgbaStringColorPicker color="rgb(0, 0, 0, 0)" onChange={handleChange} />);
  const saturation = result.container.querySelector(
    ".react-colorful__saturation .react-colorful__interactive"
  );
  const alpha = result.container.querySelector(
    ".react-colorful__alpha .react-colorful__interactive"
  );

  expect(saturation.getAttribute("aria-valuetext")).toBe("Saturation 0%, Brightness 0%");
  expect(saturation.getAttribute("aria-valuenow")).toBe("0");
  expect(alpha.getAttribute("aria-valuetext")).toBe("0%");

  fireEvent(saturation, new FakeMouseEvent("mousedown", { pageX: 0, pageY: 0 }));
  fireEvent(saturation, new FakeMouseEvent("mousemove", { pageX: 500, pageY: 0 })); // '#ff0000'
  fireEvent(alpha, new FakeMouseEvent("mousedown", { pageX: 0, pageY: 0 }));
  fireEvent(alpha, new FakeMouseEvent("mousemove", { pageX: 500, pageY: 0 }));

  expect(saturation.getAttribute("aria-valuetext")).toBe("Saturation 100%, Brightness 100%");
  expect(saturation.getAttribute("aria-valuenow")).toBe("100");
  expect(alpha.getAttribute("aria-valuetext")).toBe("100%");

  fireEvent.keyDown(saturation, { keyCode: 37 }); // left

  expect(saturation.getAttribute("aria-valuetext")).toBe("Saturation 95%, Brightness 100%");
  expect(saturation.getAttribute("aria-valuenow")).toBe("95");
});

const ariaLabels = (container) =>
  [...container.querySelectorAll(".react-colorful__interactive")].map((node) => [
    node.getAttribute("aria-label"),
    node.getAttribute("aria-valuetext"),
  ]);

it("Announces the text passed in `ariaText`", () => {
  const ariaText = {
    color: "Couleur",
    saturation: "Saturación",
    brightness: "Brillo",
    hue: "Tono",
    alpha: "Opacidad",
  };
  const result = render(<HexAlphaColorPicker color="#ff000080" ariaText={ariaText} />);

  expect(ariaLabels(result.container)).toEqual([
    ["Couleur", "Saturación 100%, Brillo 100%"],
    ["Tono", null],
    ["Opacidad", "50%"],
  ]);
  expect(result.container.firstChild.hasAttribute("ariaText")).toBe(false);
  expect(result.container.firstChild.hasAttribute("ariatext")).toBe(false);
});

it("Falls back to the English text for the keys missing in `ariaText`", () => {
  const result = render(<HexAlphaColorPicker color="#ff000080" ariaText={{ hue: "Tono" }} />);

  expect(ariaLabels(result.container)).toEqual([
    ["Color", "Saturation 100%, Brightness 100%"],
    ["Tono", null],
    ["Alpha", "50%"],
  ]);
});

it("Updates the announced text when `ariaText` changes", () => {
  const result = render(<HexColorPicker color="#ff0000" ariaText={{ hue: "Tono" }} />);
  result.rerender(<HexColorPicker color="#ff0000" ariaText={{ hue: "Matiz" }} />);

  expect(ariaLabels(result.container)[1][0]).toBe("Matiz");
});

it("Accepts any valid `div` attributes", () => {
  const result = render(<RgbStringColorPicker id="my-id" aria-hidden="false" />);

  expect(result.container.firstChild).toMatchSnapshot();
});

it("Supports any event that a regular div does", () => {
  const handleHover = vi.fn();
  const result = render(<HsvaColorPicker onMouseEnter={handleHover} />);
  fireEvent.mouseEnter(result.container.firstChild);

  expect(handleHover).toHaveReturnedTimes(1);
});

it("Renders `HexColorInput` component properly", () => {
  const result = render(
    <HexColorInput className="custom-input" color="#F00" placeholder="AABBCC" />
  );
  const input = result.container.firstChild;

  // No snapshot: React also writes the value as an attribute, Preact only as a property
  expect(input.className).toBe("custom-input");
  expect(input.placeholder).toBe("AABBCC");
  expect(input.getAttribute("spellcheck")).toBe("false");
  expect(input.value).toBe("F00");
});

it("Fires `onChange` when user changes `HexColorInput` value", () => {
  const handleChange = vi.fn((hex) => hex);
  const result = render(<HexColorInput onChange={handleChange} />);
  const input = result.container.firstChild;

  fireEvent.input(input, { target: { value: "112233" } });

  expect(handleChange).toHaveReturnedWith("#112233");
});

it("Fires custom `onBlur` when `HexColorInput` has lost focus", () => {
  const handleBlur = vi.fn((e) => e.target.value);
  const result = render(<HexColorInput color="#ffffff" onBlur={handleBlur} />);
  const input = result.container.firstChild;

  fireEvent.blur(input);

  expect(handleBlur).toHaveReturnedWith("ffffff");
});

it("Displays `#` prefix in `HexColorInput` if `prefixed` is turned on", () => {
  const result = render(<HexColorInput color="111" prefixed />);
  const input = result.container.firstChild;
  expect(input.value).toBe("#111");

  fireEvent.input(input, { target: { value: "112233" } });
  expect(input.value).toBe("#112233");
});

it("Preserves the cursor position when editing a prefixed `HexColorInput`", () => {
  const result = render(<HexColorInput color="#123456" prefixed />);
  const input = result.container.firstChild;
  input.focus();
  input.setSelectionRange(3, 3);

  fireEvent.input(input, { target: { value: "#12A3456", selectionStart: 4, selectionEnd: 4 } });

  expect(input.value).toBe("#12A345");
  expect(input.selectionStart).toBe(4);
  expect(input.selectionEnd).toBe(4);
});

it("Preserves the cursor when escaping leaves `HexColorInput` value unchanged", () => {
  const result = render(<HexColorInput color="123456" />);
  const input = result.container.firstChild;
  input.focus();
  input.setSelectionRange(2, 2);

  fireEvent.input(input, { target: { value: "12!3456", selectionStart: 3, selectionEnd: 3 } });

  expect(input.value).toBe("123456");
  expect(input.selectionStart).toBe(2);
  expect(input.selectionEnd).toBe(2);

  input.setSelectionRange(5, 5);
  result.rerender(<HexColorInput color="123456" className="rerendered" />);
  expect(input.selectionStart).toBe(5);
  expect(input.selectionEnd).toBe(5);
});

it("Does not restore the caret during an IME composition in `HexColorInput`", () => {
  const result = render(<HexColorInput color="123456" />);
  const input = result.container.firstChild;
  input.focus();
  input.setSelectionRange(2, 2);
  const setSelectionRange = vi.spyOn(input, "setSelectionRange");

  fireEvent.input(input, {
    target: { value: "12a3456", selectionStart: 3, selectionEnd: 3 },
    isComposing: true,
  });

  expect(setSelectionRange).not.toHaveBeenCalled();
});

it("Allows to enter `#rgba` and `#rrggbbaa` in `HexColorInput` if `alpha` is turned on", () => {
  const result = render(<HexColorInput color="112233" alpha />);
  const input = result.container.firstChild;
  expect(input.value).toBe("112233");

  fireEvent.input(input, { target: { value: "11223344" } });
  expect(input.value).toBe("11223344");

  fireEvent.input(input, { target: { value: "abcd" } });
  expect(input.value).toBe("abcd");
});

it("Does not allow to enter `#rrggbbaa` in `HexColorInput` if `alpha` is turned off", () => {
  const result = render(<HexColorInput color="aabbcc" />);
  const input = result.container.firstChild;
  expect(input.value).toBe("aabbcc");

  fireEvent.input(input, { target: { value: "11223344" } });
  expect(input.value).toBe("112233");
});

it.each([
  [-90, 270, 75],
  [450, 90, 25],
  [720, 0, 0],
  [360, 360, 100],
])("Displays hue %s within the slider range", (input, expected, percent) => {
  const result = render(<HslStringColorPicker color={`hsl(${input}, 100%, 50%)`} />);
  const slider = result.getByRole("slider", { name: "Hue" });
  const pointer = result.container.querySelector(".react-colorful__hue-pointer");

  expect(slider.getAttribute("aria-valuenow")).toBe(String(expected));
  expect(pointer.style.left).toBe(`${percent}%`);
});

it.each([
  [-90, 288],
  [450, 108],
  [720, 18],
])("Adjusts hue %s from its equivalent position with arrow keys", (input, expected) => {
  const onChange = vi.fn();
  const result = render(
    <HslStringColorPicker color={`hsl(${input}, 100%, 50%)`} onChange={onChange} />
  );

  fireEvent.keyDown(result.getByRole("slider", { name: "Hue" }), { keyCode: 39 });
  expect(onChange).toHaveBeenCalledWith(`hsl(${expected}, 100%, 50%)`);
});

describe("Switching between touch and mouse", () => {
  let now;
  let clock;
  beforeEach(() => {
    now = 10000;
    clock = vi.spyOn(Date, "now").mockImplementation(() => now);
  });
  afterEach(() => clock.mockRestore());

  it.each(["saturation", "hue", "alpha"])("Allows mouse input after touch on %s", (channel) => {
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();
    const { container } = render(
      <HsvaColorPicker
        color={{ h: 120, s: 50, v: 50, a: 0.5 }}
        onChange={onChange}
        onChangeEnd={onChangeEnd}
      />
    );
    const slider = container.querySelector(
      `.react-colorful__${channel} .react-colorful__interactive`
    );
    const touch = { pageX: 25, pageY: 25, identifier: 1 };
    fireEvent.touchStart(slider, { touches: [touch], changedTouches: [touch] });
    fireEvent.touchEnd(slider, { touches: [], changedTouches: [touch] });
    onChange.mockClear();
    fireEvent(slider, new FakeMouseEvent("mousedown", { pageX: 85, pageY: 85 }));
    expect(onChange).not.toHaveBeenCalled(); // Compatibility events immediately after touch.
    now += 2000;
    fireEvent(slider, new FakeMouseEvent("mousedown", { pageX: 85, pageY: 85 }));
    expect(onChange).toHaveBeenCalledTimes(1);
    fireEvent(window, new FakeMouseEvent("mousemove", { pageX: 65, pageY: 65 }));
    expect(onChange).toHaveBeenCalledTimes(2);
    fireEvent(window, new FakeMouseEvent("mouseup"));
    expect(onChangeEnd).toHaveBeenCalledTimes(2);
    onChange.mockClear();
    fireEvent(window, new FakeMouseEvent("mousemove", { pageX: 95, pageY: 95 }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
it("Ends a touch interaction on `touchcancel`", () => {
  const onChange = vi.fn();
  const onChangeEnd = vi.fn();
  const { container } = render(
    <HsvColorPicker
      color={{ h: 0, s: 100, v: 100 }}
      onChange={onChange}
      onChangeEnd={onChangeEnd}
    />
  );
  const hue = container.querySelector(".react-colorful__hue .react-colorful__interactive");
  const touch = { pageX: 25, pageY: 5, identifier: 1 };
  fireEvent.touchStart(hue, { touches: [touch], changedTouches: [touch] });
  fireEvent.touchCancel(window, { touches: [], changedTouches: [touch] });
  expect(onChangeEnd).toHaveBeenCalledTimes(1);

  onChange.mockClear();
  fireEvent.touchMove(window, { touches: [{ pageX: 55, pageY: 5, identifier: 2 }] });
  expect(onChange).not.toHaveBeenCalled();
});

it("Redraws the color with a new color model, without calling `onChange`", () => {
  // Two models for the same HEX format; the second one shows every hue turned by 180°
  const plain = {
    defaultColor: "000",
    toInternal: hexToHsva,
    fromInternal: hsvaToHex,
    equal: equalHex,
  };
  const turned = Object.assign({}, plain, {
    toInternal: (hex) => {
      const hsva = hexToHsva(hex);
      return Object.assign(hsva, { h: (hsva.h + 180) % 360 });
    },
  });
  const handleChange = vi.fn();
  const hue = (container) =>
    parseFloat(container.querySelector(".react-colorful__hue-pointer").style.left);

  const { container, rerender } = render(
    <ColorPicker colorModel={plain} color="#f00" onChange={handleChange} />
  );
  expect(hue(container)).toBe(0);

  rerender(<ColorPicker colorModel={turned} color="#f00" onChange={handleChange} />);
  expect(hue(container)).toBe(50);
  expect(handleChange).not.toHaveBeenCalled();
});

describe("A new color model", () => {
  const plain = {
    defaultColor: "000",
    toInternal: hexToHsva,
    fromInternal: hsvaToHex,
    equal: equalHex,
  };
  // The same conversions in a new object: only the model's identity changes
  const other = Object.assign({}, plain);
  const hue = (container) =>
    parseFloat(container.querySelector(".react-colorful__hue-pointer").style.left);

  it("Keeps the pending `onChangeEnd` of a drag, and sends it on release", () => {
    const handleChange = vi.fn();
    const handleChangeEnd = vi.fn();
    // A controlled picker: the parent passes back every color it gets
    const Parent = ({ model }) => {
      const [color, setColor] = React.useState("#f00");
      return (
        <ColorPicker
          colorModel={model}
          color={color}
          onChange={(newColor) => {
            handleChange(newColor);
            setColor(newColor);
          }}
          onChangeEnd={handleChangeEnd}
        />
      );
    };
    const { container, rerender } = render(<Parent model={plain} />);
    const saturation = container.querySelector(
      ".react-colorful__saturation .react-colorful__interactive"
    );

    fireEvent(saturation, new FakeMouseEvent("mousedown", { pageX: 30, pageY: 30 }));
    rerender(<Parent model={other} />);
    expect(handleChangeEnd).not.toHaveBeenCalled();

    fireEvent(saturation, new FakeMouseEvent("mouseup", { pageX: 30, pageY: 30 }));
    expect(handleChangeEnd).toHaveBeenCalledTimes(1);
    expect(handleChangeEnd).toHaveBeenCalledWith(handleChange.mock.calls[0][0]);
  });

  it("Doesn't take a `color` prop the parent hasn't updated yet for a new color", () => {
    const handleChangeEnd = vi.fn();
    // The parent never passes the picked color back
    const { container, rerender } = render(
      <ColorPicker colorModel={plain} color="#f00" onChangeEnd={handleChangeEnd} />
    );
    const node = container.querySelector(".react-colorful__hue .react-colorful__interactive");
    node.focus();

    fireEvent.keyDown(node, { keyCode: 39 });
    expect(hue(container)).toBe(5);
    rerender(<ColorPicker colorModel={other} color="#f00" onChangeEnd={handleChangeEnd} />);
    // Still where the user moved it (redrawn from #ff4d00, 18.1°), not back at the prop's red
    expect(hue(container)).toBeCloseTo(5, 0);

    fireEvent.keyUp(node, { keyCode: 39 });
    expect(handleChangeEnd).toHaveBeenCalledTimes(1);
    expect(handleChangeEnd).toHaveBeenCalledWith("#ff4d00");
  });

  it("Sends the color it picked to `onChangeEnd`, not an equal prop in another spelling", () => {
    const handleChangeEnd = vi.fn();
    const { container, rerender } = render(
      <ColorPicker colorModel={plain} color="#f00" onChangeEnd={handleChangeEnd} />
    );
    const node = container.querySelector(".react-colorful__hue .react-colorful__interactive");
    node.focus();

    fireEvent.keyDown(node, { keyCode: 39 });
    rerender(<ColorPicker colorModel={other} color="FF4D00" onChangeEnd={handleChangeEnd} />);
    fireEvent.keyUp(node, { keyCode: 39 });

    expect(handleChangeEnd).toHaveBeenCalledWith("#ff4d00");
  });
});

it("Removes active drag listeners when an iframe picker unmounts", () => {
  const iframe = document.createElement("iframe");
  document.body.appendChild(iframe);
  const container = iframe.contentDocument.createElement("div");
  iframe.contentDocument.body.appendChild(container);
  const onChange = vi.fn();
  const onChangeEnd = vi.fn();
  try {
    const { unmount } = render(
      <HexColorPicker color="#ff0000" onChange={onChange} onChangeEnd={onChangeEnd} />,
      { container }
    );
    const hue = container.querySelector(".react-colorful__hue .react-colorful__interactive");
    Object.defineProperty(hue, "getBoundingClientRect", {
      value: () => ({ left: 0, top: 0, width: 100, height: 100 }),
    });
    fireEvent(hue, new FakeMouseEvent("mousedown", { pageX: 50, pageY: 0 }));
    expect(onChange).toHaveBeenCalled();
    unmount();
    fireEvent(iframe.contentWindow, new FakeMouseEvent("mouseup", { buttons: 0 }));
    expect(onChangeEnd).not.toHaveBeenCalled();
  } finally {
    iframe.remove();
  }
});
