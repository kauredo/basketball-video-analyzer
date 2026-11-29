// The visual timeline's lanes: one per category, parents followed by their
// children, empty ones included. A parent's count rolls up its children's clips.

export interface LaneCategory { id: number; name: string; color: string; children?: LaneCategory[] }
export interface LaneClip { id: number; categoryIds: number[] }
export interface Lane { category: LaneCategory; parentId: number | null; ownClipIds: number[]; childClipIds: number[]; count: number }

/** `family` is `categoryFamily(categories)` from clipFilters.ts, computed by the caller. */
export function buildLanes(categories: LaneCategory[], clips: LaneClip[], family: Map<number, Set<number>>): Lane[] {
  const tagged = (id: number) => clips.filter((c) => c.categoryIds.includes(id)).map((c) => c.id);
  const lanes: Lane[] = [];
  for (const parent of categories) {
    const own = tagged(parent.id);
    const members = family.get(parent.id) ?? new Set([parent.id]);
    const inFamily = clips.filter((c) => c.categoryIds.some((id) => members.has(id))).map((c) => c.id);
    const ownSet = new Set(own);
    lanes.push({
      category: parent,
      parentId: null,
      ownClipIds: own,
      childClipIds: inFamily.filter((id) => !ownSet.has(id)),
      count: inFamily.length,
    });
    for (const child of parent.children ?? []) {
      const childOwn = tagged(child.id);
      lanes.push({ category: child, parentId: parent.id, ownClipIds: childOwn, childClipIds: [], count: childOwn.length });
    }
  }
  return lanes;
}
