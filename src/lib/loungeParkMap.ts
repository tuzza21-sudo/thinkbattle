import { loungeParkMapDefs, type LoungeParkMapDef } from './loungeParkMapData.js';

/**
 * Where a national park is on its region's locator map (2026-12-02, by the owner: as the Japanese trip shows where a town is).
 * The maps are public/lounge/class/parks/map-*.svg, drawn by scripts/lounge-park-maps.mjs from Natural Earth (public domain); a map
 * is a box of the earth per panel (Alaska and Hawaii, and the Andes, have several), and a park's [lat, lon] falls in one of them.
 */
export type LoungeParkMapPoint = { src: string; width: number; height: number; left: number; top: number };

export const loungeParkMapOf = (city: string): LoungeParkMapDef | undefined => loungeParkMapDefs[city];

/** Where a [lat, lon] falls on a region's map, in percent of its width and height; undefined when no panel holds it. */
export function loungeParkMapPoint(city: string, [lat, lon]: readonly [number, number]): LoungeParkMapPoint | undefined {
  const map = loungeParkMapOf(city);
  const panel = map?.panels.find(item => lon >= item.west && lon <= item.east && lat <= item.north && lat >= item.south);
  if (!map || !panel) return undefined;
  const x = panel.x + (lon - panel.west) / (panel.east - panel.west) * panel.w, y = panel.y + (panel.north - lat) / (panel.north - panel.south) * panel.h;
  return { src: map.src, width: map.width, height: map.height, left: x / map.width * 100, top: y / map.height * 100 };
}
