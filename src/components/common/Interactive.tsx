import React, { useRef, useMemo } from "react";

import { useEventCallback } from "../../hooks/useEventCallback";
import { useIsomorphicLayoutEffect } from "../../hooks/useIsomorphicLayoutEffect";
import { clamp } from "../../utils/clamp";

export interface Interaction {
  left: number;
  top: number;
}

// Check if an event was triggered by touch
const isTouch = (event: MouseEvent | TouchEvent): event is TouchEvent => "touches" in event;

// Finds a proper touch point by its identifier
const getTouchPoint = (touches: TouchList, touchId: null | number): Touch | undefined => {
  for (let i = 0; i < touches.length; i++) {
    const touch = touches[i];
    if (touch.identifier === touchId) return touch;
  }
};

// Finds the proper window object to fix iframe embedding issues
const getParentWindow = (node?: HTMLDivElement | null): Window => {
  return (node && node.ownerDocument.defaultView) || self;
};

// Returns a relative position of the pointer inside the node's bounding box
const getRelativePosition = (
  node: HTMLDivElement,
  event: MouseEvent | TouchEvent,
  touchId: null | number
): Interaction => {
  const rect = node.getBoundingClientRect();
  const parentWindow = getParentWindow(node);

  // Get user's pointer position from `touches` array if it's a `TouchEvent`
  const pointer = isTouch(event)
    ? getTouchPoint(event.touches, touchId) || event.touches[0]
    : event;

  return {
    left: clamp((pointer.pageX - (rect.left + parentWindow.pageXOffset)) / rect.width),
    top: clamp((pointer.pageY - (rect.top + parentWindow.pageYOffset)) / rect.height),
  };
};

interface Props {
  onMove: (interaction: Interaction) => void;
  onKey: (offset: Interaction) => void;
  onEnd?: () => void;
  children: React.ReactNode;
}

const InteractiveBase = ({ onMove, onKey, onEnd, ...rest }: Props) => {
  const container = useRef<HTMLDivElement>(null);
  const onMoveCallback = useEventCallback<Interaction>(onMove);
  const onKeyCallback = useEventCallback<Interaction>(onKey);
  const onEndCallback = useEventCallback<void>(onEnd);
  const touchId = useRef<null | number>(null);

  const [handleMoveStart, handleKeyDown, handleKeyUp, toggleDocumentEvents] = useMemo(() => {
    // Whether the current gesture is a touch one, and when touch activity was last seen.
    // Browsers fire compatibility mouse events right after a tap, so mouse input is ignored
    // for a short while after a touch instead of permanently.
    let hasTouch = false;
    let lastTouch = 0;

    const handleMoveStart = (event: React.MouseEvent | React.TouchEvent) => {
      const nativeEvent = event.nativeEvent;
      const el = container.current;
      const startsWithTouch = isTouch(nativeEvent);
      // Ignore non-primary buttons and emulated mouse events right after touch interactions.
      if (
        !el ||
        (!startsWithTouch && ((nativeEvent as MouseEvent).button || Date.now() - lastTouch < 800))
      ) {
        return;
      }

      // Prevent text selection. Touch handlers skip `preventDefault`: browsers make touch
      // listeners passive by default (https://github.com/facebook/react/issues/19651).
      if (!startsWithTouch) nativeEvent.preventDefault();

      // Remove the previous gesture listeners before changing input type.
      toggleDocumentEvents(false);
      hasTouch = startsWithTouch;

      if (startsWithTouch) {
        lastTouch = Date.now();
        const changedTouches = (nativeEvent as TouchEvent).changedTouches || [];
        if (changedTouches.length) touchId.current = changedTouches[0].identifier;
      }

      el.focus();
      toggleDocumentEvents(true);
      onMoveCallback(getRelativePosition(el, nativeEvent, touchId.current));
    };

    const handleMove = (event: MouseEvent | TouchEvent) => {
      const movesWithTouch = isTouch(event);
      // Only prevent text selection for mouse events (see handleMoveStart).
      if (movesWithTouch) lastTouch = Date.now();
      else event.preventDefault();

      // If user moves the pointer outside of the window or iframe bounds and release it there,
      // `mouseup`/`touchend` won't be fired. In order to stop the picker from following the cursor
      // after the user has moved the mouse/finger back to the document, we check `event.buttons`
      // and `event.touches`. It allows us to detect that the user is just moving his pointer
      // without pressing it down
      const pressed = movesWithTouch
        ? (event as TouchEvent).touches.length
        : (event as MouseEvent).buttons;

      if (pressed && container.current) {
        onMoveCallback(getRelativePosition(container.current, event, touchId.current));
      } else {
        toggleDocumentEvents(false);
        onEndCallback();
      }
    };

    const handleMoveEnd = (event: MouseEvent | TouchEvent) => {
      // Another finger ended. Keep the gesture while the tracked touch is still down.
      if (isTouch(event) && getTouchPoint(event.touches, touchId.current)) return;
      if (hasTouch) lastTouch = Date.now();
      toggleDocumentEvents(false);
      onEndCallback();
    };

    const handleKeyDown = (event: React.KeyboardEvent) => {
      const keyCode = event.which || event.keyCode;

      // Ignore all keys except arrow ones
      if (keyCode < 37 || keyCode > 40) return;
      // Do not scroll page by arrow keys when document is focused on the element
      event.preventDefault();
      // Send relative offset to the parent component.
      // We use codes (37←, 38↑, 39→, 40↓) instead of keys ('ArrowRight', 'ArrowDown', etc)
      // to reduce the size of the library
      onKeyCallback({
        left: keyCode === 39 ? 0.05 : keyCode === 37 ? -0.05 : 0,
        top: keyCode === 40 ? 0.05 : keyCode === 38 ? -0.05 : 0,
      });
    };

    const handleKeyUp = (event: React.KeyboardEvent) => {
      const keyCode = event.which || event.keyCode;
      if (keyCode >= 37 && keyCode <= 40) onEndCallback();
    };

    function toggleDocumentEvents(state?: boolean) {
      const el = container.current;
      const parentWindow = getParentWindow(el);

      // Add or remove additional pointer event listeners
      const toggleEvent = state ? parentWindow.addEventListener : parentWindow.removeEventListener;
      toggleEvent(hasTouch ? "touchmove" : "mousemove", handleMove);
      toggleEvent(hasTouch ? "touchend" : "mouseup", handleMoveEnd);
      if (hasTouch) toggleEvent("touchcancel", handleMoveEnd);
    }

    return [handleMoveStart, handleKeyDown, handleKeyUp, toggleDocumentEvents];
  }, [onKeyCallback, onMoveCallback, onEndCallback]);

  // Remove window event listeners before unmounting clears the node ref
  useIsomorphicLayoutEffect(() => toggleDocumentEvents, [toggleDocumentEvents]);

  return (
    <div
      {...rest}
      onTouchStart={handleMoveStart}
      onMouseDown={handleMoveStart}
      className="react-colorful__interactive"
      ref={container}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      tabIndex={0}
      role="slider"
    />
  );
};

export const Interactive = React.memo(InteractiveBase);
