export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 2;

export function zoomFromWheel(currentZoom: number, deltaY: number): number {
  const next = currentZoom * Math.exp(-deltaY * 0.0015);
  // Fit can show a large tree below the ordinary wheel limit.
  const floor = Math.min(MIN_ZOOM, currentZoom);
  return Math.max(floor, Math.round(Math.min(MAX_ZOOM, next) * 10000) / 10000);
}

export function fitBounds(width: number, height: number, bounds: DOMRect[], zoom: number) {
  if (!bounds.length || width <= 48 || height <= 48) return null;
  const left = Math.min(...bounds.map(rect => rect.left));
  const right = Math.max(...bounds.map(rect => rect.right));
  const top = Math.min(...bounds.map(rect => rect.top));
  const bottom = Math.max(...bounds.map(rect => rect.bottom));
  if (right <= left || bottom <= top) return null;
  return {
    zoom: Math.min(MAX_ZOOM, (width - 48) * zoom / (right - left), (height - 48) * zoom / (bottom - top)),
    centerX: (left + right) / 2,
    centerY: (top + bottom) / 2
  };
}

export function anchoredScrollOffset(
  scrollOffset: number,
  pointerOffset: number,
  leadingPadding: number,
  previousZoom: number,
  nextZoom: number
): number {
  const worldOffset = (scrollOffset + pointerOffset - leadingPadding) / previousZoom;
  return Math.max(0, worldOffset * nextZoom - pointerOffset + leadingPadding);
}

export function centeredScrollOffset(
  currentScroll: number,
  viewportStart: number,
  viewportSize: number,
  itemStart: number,
  itemSize: number,
  maximumScroll: number
): number {
  const itemCenterInViewport = itemStart - viewportStart + itemSize / 2;
  const target = currentScroll + itemCenterInViewport - viewportSize / 2;
  return Math.min(Math.max(0, target), Math.max(0, maximumScroll));
}

export function scrollAnimationDuration(distance: number): number {
  return Math.round(Math.min(460, 220 + Math.max(0, distance) * 0.18));
}

export function resizeWorldDelta(pointerDelta: number, scrollDelta: number, zoom: number): number {
  return (pointerDelta + scrollDelta) / Math.max(MIN_ZOOM, zoom);
}

export function edgeAutoScrollVelocity(
  pointerPosition: number,
  viewportStart: number,
  viewportEnd: number,
  edgeZone = 56,
  maximumVelocity = 560
): number {
  if (pointerPosition > viewportEnd - edgeZone) {
    const intensity = Math.min(1, Math.max(0, (pointerPosition - (viewportEnd - edgeZone)) / edgeZone));
    return maximumVelocity * intensity * intensity;
  }
  if (pointerPosition < viewportStart + edgeZone) {
    const intensity = Math.min(1, Math.max(0, (viewportStart + edgeZone - pointerPosition) / edgeZone));
    return -maximumVelocity * intensity * intensity;
  }
  return 0;
}
