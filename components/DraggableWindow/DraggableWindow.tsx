"use client";
import React, { useRef, useState, useCallback, useLayoutEffect } from "react";
import Draggable from "react-draggable";
import { ResizableBox } from "react-resizable";
import { useWindowSize } from "../../hooks/useWindowSize";
import { WindowContext } from "./WindowContext";
import "react-resizable/css/styles.css";

interface DraggableWindowProps {
  cancelSelector: string;
  zIndex?: number;
  zIndexBase?: number;
  width?: string;
  height?: string;
  maxWidth?: string;
  maxHeight?: string;
  className?: string;
  onFocus?: () => void;
  minimized?: boolean;
  onMinimize?: () => void;
  /** Dialogs pass false: Win7 dialogs have a fixed size */
  resizable?: boolean;
  children: React.ReactNode;
}

// Parse CSS size string to px number, fallback to default.
// vh/vw need the browser window: on the server (and in the first client render, so hydration
// matches) they use the fallback, and the real size is set in a layout effect after mount.
function toPx(val: string | undefined, fallback: number, useViewport = true): number {
  if (!val) return fallback;
  if (val.endsWith("px")) return parseFloat(val);
  if (!useViewport || typeof window === "undefined") return fallback;
  if (val.endsWith("vh")) return (parseFloat(val) / 100) * window.innerHeight;
  if (val.endsWith("vw")) return (parseFloat(val) / 100) * window.innerWidth;
  return fallback;
}

function DraggableWindow({
  cancelSelector,
  zIndex = 0,
  zIndexBase = 1000,
  width,
  height,
  maxWidth = "800px",
  maxHeight = "85vh",
  className = "",
  onFocus,
  minimized = false,
  onMinimize,
  resizable = true,
  children,
}: DraggableWindowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isSmallScreen = useWindowSize();
  const isFixedSize = Boolean(width || height);
  // react-draggable preventDefaults touchstart outside `cancel`, which swallows taps on title-bar buttons
  const cancel = `${cancelSelector}, button`;

  const initW = isFixedSize ? toPx(width, 750, false) : 600;
  const initH = isFixedSize ? toPx(height, 500, false) : 400;

  const [size, setSize] = useState({ w: initW, h: initH });
  const [maximized, setMaximized] = useState(false);
  const [preMaxSize, setPreMaxSize] = useState({ w: initW, h: initH });
  const [maxSize, setMaxSize] = useState<[number, number]>([Infinity, Infinity]);

  // Browser-only sizes (vh/vw and the window bounds), applied before the first paint
  useLayoutEffect(() => {
    if (!isFixedSize) return;
    const s = { w: toPx(width, 750), h: toPx(height, 500) };
    setSize(s);
    setPreMaxSize(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    const onWin = () => setMaxSize([window.innerWidth, window.innerHeight]);
    onWin();
    window.addEventListener("resize", onWin);
    return () => window.removeEventListener("resize", onWin);
  }, []);

  const onResize = useCallback((_: React.SyntheticEvent, { size: s }: { size: { width: number; height: number } }) => {
    setSize({ w: s.width, h: s.height });
  }, []);

  const handleMinimize = (e: React.MouseEvent) => {
    e.stopPropagation();
    onMinimize?.();
    if (maximized) setMaximized(false);
  };

  const handleMaximize = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!maximized) {
      setPreMaxSize(size);
      setSize({ w: window.innerWidth, h: window.innerHeight - 40 }); // 40px = taskbar
      setMaximized(true);
    } else {
      setSize(preMaxSize);
      setMaximized(false);
    }
  };

  // Windows are full-screen on small screens, so dragging them only pushes them off-screen
  if (isSmallScreen) {
    return (
      <WindowContext.Provider value={{ onMinimize: handleMinimize, onMaximize: handleMaximize }}>
        <Draggable
          nodeRef={ref as React.RefObject<HTMLElement>}
          bounds="parent"
          defaultClassName=""
          defaultClassNameDragging=""
          defaultClassNameDragged=""
          cancel={cancel}
          disabled
          defaultPosition={{ x: 0, y: 0 }}
        >
          <div
            ref={ref}
            className={`absolute ${className}`}
            style={{
              // inline so 7.css's `.window { position: relative }` can't stack windows below the screen
              position: "absolute",
              top: 0,
              left: 0,
              width: "100vw",
              height: `calc(100vh - 44px)`,
              zIndex: zIndexBase + zIndex,
              display: minimized ? "none" : "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
            onMouseDown={onFocus}
            onTouchStart={onFocus as unknown as React.TouchEventHandler}
          >
            {children}
          </div>
        </Draggable>
      </WindowContext.Provider>
    );
  }

  return (
    <WindowContext.Provider value={{ onMinimize: handleMinimize, onMaximize: handleMaximize }}>
      <Draggable
        nodeRef={ref as React.RefObject<HTMLElement>}
        bounds="parent"
        defaultClassName=""
        defaultClassNameDragging=""
        defaultClassNameDragged=""
        cancel={cancel}
        scale={1}
        position={maximized ? { x: 0, y: 0 } : undefined}
        defaultPosition={{ x: 0, y: 0 }}
      >
        <div
          ref={ref}
          className="absolute"
          style={{
            top: maximized ? 0 : `${4 + zIndex * 2}%`,
            left: maximized ? 0 : `${15 + zIndex * 3}%`,
            zIndex: zIndexBase + zIndex,
            display: minimized ? "none" : undefined,
          }}
          onMouseDown={onFocus}
        >
          <ResizableBox
            width={size.w}
            height={size.h}
            onResize={onResize}
            minConstraints={[260, 28]}
            maxConstraints={maxSize}
            resizeHandles={maximized || !resizable ? [] : ["se", "sw", "ne", "nw", "e", "w", "n", "s"]}
            className={`${className}`}
            style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}
          >
            <>{children}</>
          </ResizableBox>
        </div>
      </Draggable>
    </WindowContext.Provider>
  );
}

export default DraggableWindow;
