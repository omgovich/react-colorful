import React from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { useHexColorInput } from "../src";

afterEach(cleanup);

const CustomInput = ({ inputRef, ...props }) => {
  const inputProps = useHexColorInput(props);
  return <input ref={inputRef} {...inputProps} />;
};

it("Forwards native input props and lets a custom component attach a ref", () => {
  const ref = React.createRef();
  const { getByRole } = render(
    <CustomInput inputRef={ref} aria-label="Brand color" placeholder="AABBCC" disabled />
  );
  const input = getByRole("textbox", { name: "Brand color" });
  expect(ref.current).toBe(input);
  expect(input.placeholder).toBe("AABBCC");
  expect(input.disabled).toBe(true);
  expect(input.getAttribute("spellcheck")).toBe("false");
});

it("Keeps partial input locally and sends only valid, prefixed colors", () => {
  const onChange = vi.fn();
  const { getByRole } = render(<CustomInput color="#ffffff" onChange={onChange} />);
  const input = getByRole("textbox");
  fireEvent.input(input, { target: { value: "12" } });
  expect(input.value).toBe("12");
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.input(input, { target: { value: "12z3" } });
  expect(input.value).toBe("123");
  expect(onChange).toHaveBeenCalledWith("#123");
});

it("Resets incomplete input on blur and still calls the supplied blur handler", () => {
  const onBlur = vi.fn();
  const { getByRole } = render(<CustomInput color="#abcdef" prefixed onBlur={onBlur} />);
  const input = getByRole("textbox");
  fireEvent.input(input, { target: { value: "#ab" } });
  fireEvent.blur(input);
  expect(input.value).toBe("#abcdef");
  expect(onBlur).toHaveBeenCalledTimes(1);
});

it("Updates from external colors and new callbacks", () => {
  const previous = vi.fn();
  const current = vi.fn();
  const { getByRole, rerender } = render(<CustomInput color="#123456" onChange={previous} />);
  const input = getByRole("textbox");
  rerender(<CustomInput color="#abcdef" onChange={current} />);
  expect(input.value).toBe("abcdef");
  expect(previous).not.toHaveBeenCalled();
  expect(current).not.toHaveBeenCalled();
  fireEvent.input(input, { target: { value: "aabbcc" } });
  expect(current).toHaveBeenCalledWith("#aabbcc");
  expect(previous).not.toHaveBeenCalled();
});

it("Supports changing alpha and prefix options", () => {
  const onChange = vi.fn();
  const { getByRole, rerender } = render(<CustomInput onChange={onChange} />);
  const input = getByRole("textbox");
  fireEvent.input(input, { target: { value: "11223344" } });
  expect(input.value).toBe("112233");
  expect(onChange).toHaveBeenLastCalledWith("#112233");
  rerender(<CustomInput alpha prefixed onChange={onChange} />);
  fireEvent.input(input, { target: { value: "#11223344" } });
  expect(input.value).toBe("#11223344");
  expect(onChange).toHaveBeenLastCalledWith("#11223344");
});

it("Can be used without options", () => {
  const Input = () => <input {...useHexColorInput()} />;
  const { getByRole } = render(<Input />);
  const input = getByRole("textbox");
  fireEvent.input(input, { target: { value: "abc" } });
  expect(input.value).toBe("abc");
});
