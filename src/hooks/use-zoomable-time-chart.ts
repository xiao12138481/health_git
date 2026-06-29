'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

export interface ZoomableTimePoint {
  x: number;
}

interface ZoomRange {
  startX: number;
  endX: number;
}

interface PanState {
  startClientX: number;
  startRange: ZoomRange;
  containerWidth: number;
}

function clamp(value: number, min: number, max: number) {
  /*限制数值在指定区间内*/
  return Math.min(Math.max(value, min), max);
}

function findClosestPointIndex<T extends ZoomableTimePoint>(points: T[], targetX: number) {
  /*使用二分查找定位最接近目标时间点的索引*/
  if (points.length === 0) {
    return -1;
  }

  let left = 0;
  let right = points.length - 1;

  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    if (points[mid].x < targetX) {
      left = mid + 1;
    } else {
      right = mid;
    }
  }

  if (left === 0) {
    return 0;
  }

  const prevIndex = left - 1;
  return Math.abs(points[left].x - targetX) < Math.abs(points[prevIndex].x - targetX)
    ? left
    : prevIndex;
}

export function useZoomableTimeChart<T extends ZoomableTimePoint>(
  points: T[],
  options?: { minSpanMs?: number },
) {
  /*图表交互层引用、缩放状态和悬浮点状态*/
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const panStateRef = useRef<PanState | null>(null);
  const [zoomRange, setZoomRange] = useState<ZoomRange | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [hoveredPoint, setHoveredPoint] = useState<T | null>(null);

  const minSpanMs = options?.minSpanMs ?? 30 * 60 * 1000;

  /*根据鼠标位置更新当前悬浮的数据点*/
  const updateHoveredPoint = useCallback((clientX: number, container: HTMLDivElement) => {
    if (points.length === 0) {
      setHoveredPoint(null);
      return;
    }

    const rect = container.getBoundingClientRect();
    const ratio = clamp((clientX - rect.left) / Math.max(rect.width, 1), 0, 1);
    const fullStart = points[0].x;
    const fullEnd = points[points.length - 1].x;
    const currentStart = zoomRange?.startX ?? fullStart;
    const currentEnd = zoomRange?.endX ?? fullEnd;
    const currentX = currentStart + (currentEnd - currentStart) * ratio;
    const nextIndex = findClosestPointIndex(points, currentX);

    setHoveredPoint(nextIndex >= 0 ? points[nextIndex] : null);
  }, [points, zoomRange]);

  /*恢复到完整时间范围*/
  const resetZoom = useCallback(() => {
    setZoomRange(null);
  }, []);

  /*当缩放范围超出边界时自动纠正*/
  useEffect(() => {
    if (!zoomRange || points.length < 2) {
      return;
    }

    const fullStart = points[0].x;
    const fullEnd = points[points.length - 1].x;
    const nextStart = clamp(zoomRange.startX, fullStart, fullEnd);
    const nextEnd = clamp(zoomRange.endX, fullStart, fullEnd);

    if (nextStart !== zoomRange.startX || nextEnd !== zoomRange.endX) {
      if (nextEnd - nextStart <= 0) {
        setZoomRange(null);
      } else {
        setZoomRange({ startX: nextStart, endX: nextEnd });
      }
    }
  }, [points, zoomRange]);

  /*处理鼠标滚轮缩放时间窗口*/
  const handleChartWheel = useCallback((event: {
    preventDefault: () => void;
    clientX: number;
    deltaY: number;
    currentTarget: HTMLDivElement;
  }) => {
    if (points.length < 3) {
      return;
    }

    event.preventDefault();

    const rect = event.currentTarget.getBoundingClientRect();
    const cursorRatio = clamp((event.clientX - rect.left) / Math.max(rect.width, 1), 0, 1);

    const fullStart = points[0].x;
    const fullEnd = points[points.length - 1].x;
    const currentStart = zoomRange?.startX ?? fullStart;
    const currentEnd = zoomRange?.endX ?? fullEnd;
    const currentSpan = currentEnd - currentStart;
    const fullSpan = fullEnd - fullStart;

    if (currentSpan <= 0 || fullSpan <= 0) {
      return;
    }

    const anchorX = currentStart + currentSpan * cursorRatio;
    const zoomFactor = event.deltaY > 0 ? 1.18 : 0.82;
    const nextSpan = clamp(currentSpan * zoomFactor, Math.max(fullSpan / 40, minSpanMs), fullSpan);

    let nextStart = anchorX - (anchorX - currentStart) * (nextSpan / currentSpan);
    let nextEnd = nextStart + nextSpan;

    if (nextStart < fullStart) {
      nextStart = fullStart;
      nextEnd = fullStart + nextSpan;
    }

    if (nextEnd > fullEnd) {
      nextEnd = fullEnd;
      nextStart = fullEnd - nextSpan;
    }

    if (nextSpan >= fullSpan * 0.98) {
      setZoomRange(null);
      return;
    }

    setZoomRange({
      startX: Math.max(fullStart, nextStart),
      endX: Math.min(fullEnd, nextEnd),
    });

    updateHoveredPoint(event.clientX, event.currentTarget);
  }, [minSpanMs, points, updateHoveredPoint, zoomRange]);

  /*开始拖拽平移图表*/
  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || points.length < 2) {
      return;
    }

    event.preventDefault();
    updateHoveredPoint(event.clientX, event.currentTarget);

    const fullStart = points[0].x;
    const fullEnd = points[points.length - 1].x;
    const currentRange = zoomRange ?? { startX: fullStart, endX: fullEnd };

    if (currentRange.endX - currentRange.startX >= fullEnd - fullStart) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    panStateRef.current = {
      startClientX: event.clientX,
      startRange: currentRange,
      containerWidth: rect.width,
    };
    setIsPanning(true);
  }, [points, updateHoveredPoint, zoomRange]);

  /*拖拽过程中平移当前缩放窗口*/
  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const panState = panStateRef.current;

    if (!panState || points.length < 2) {
      updateHoveredPoint(event.clientX, event.currentTarget);
      return;
    }

    event.preventDefault();

    const fullStart = points[0].x;
    const fullEnd = points[points.length - 1].x;
    const fullSpan = fullEnd - fullStart;
    const windowSpan = panState.startRange.endX - panState.startRange.startX;
    const deltaRatio = (event.clientX - panState.startClientX) / Math.max(panState.containerWidth, 1);
    const deltaX = deltaRatio * windowSpan;

    let nextStart = panState.startRange.startX - deltaX;
    let nextEnd = panState.startRange.endX - deltaX;

    if (nextStart < fullStart) {
      nextStart = fullStart;
      nextEnd = fullStart + windowSpan;
    }

    if (nextEnd > fullEnd) {
      nextEnd = fullEnd;
      nextStart = fullEnd - windowSpan;
    }

    if (windowSpan >= fullSpan) {
      setZoomRange(null);
      return;
    }

    setZoomRange({
      startX: nextStart,
      endX: nextEnd,
    });

    updateHoveredPoint(event.clientX, event.currentTarget);
  }, [points, updateHoveredPoint]);

  /*结束拖拽并释放指针捕获*/
  const handlePointerUp = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    panStateRef.current = null;
    setIsPanning(false);
    updateHoveredPoint(event.clientX, event.currentTarget);
  }, [updateHoveredPoint]);

  /*鼠标离开交互层时清除悬浮状态*/
  const handlePointerLeave = useCallback(() => {
    if (!isPanning) {
      setHoveredPoint(null);
    }
  }, [isPanning]);

  /*注册原生滚轮事件，避免浏览器默认滚动页面*/
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) {
      return;
    }

    const nativeWheelHandler = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();

      handleChartWheel({
        preventDefault: () => event.preventDefault(),
        clientX: event.clientX,
        deltaY: event.deltaY,
        currentTarget: overlay,
      });
    };

    overlay.addEventListener('wheel', nativeWheelHandler, { passive: false });

    return () => {
      overlay.removeEventListener('wheel', nativeWheelHandler);
    };
  }, [handleChartWheel]);

  /*返回交互层需要的引用、状态和事件处理器*/
  return {
    overlayRef,
    zoomRange,
    isPanning,
    hoveredPoint,
    resetZoom,
    overlayProps: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerUp,
      onPointerLeave: handlePointerLeave,
      onContextMenu: (event: ReactPointerEvent<HTMLDivElement>) => event.preventDefault(),
    },
  };
}
