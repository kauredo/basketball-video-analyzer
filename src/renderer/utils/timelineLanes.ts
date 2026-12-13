// The visual timeline's lanes: one per category, parents followed by their
// children, empty ones included. A parent's count rolls up its children's clips.

import type { CategoryNode } from "./clipFilters";

export interface LaneClip { id: number; categoryIds: number[] }
export interface Lane { category: CategoryNode; parentId: number | null; ownClipIds: number[]; childClipIds: number[]; count: number }

/** `family` is `categoryFamily(categories)` from clipFilters.ts, computed by the caller. */
export function buildLanes(categories: CategoryNode[], clips: LaneClip[], family: Map<number, Set<number>>): Lane[] {
  // Single O(clips) bucket pass instead of rescanning all clips per category.
  const ownByCat = new Map<number, number[]>();
  const familyByParent = new Map<number, number[]>();
  const memberToParents = new Map<number, number[]>();

  for (const parent of categories) {
    ownByCat.set(parent.id, []);
    familyByParent.set(parent.id, []);
    const members = family.get(parent.id) ?? new Set([parent.id]);
    for (const memberId of members) {
      let list = memberToParents.get(memberId);
      if (!list) {
        list = [];
        memberToParents.set(memberId, list);
      }
      list.push(parent.id);
    }
    for (const child of parent.children ?? []) {
      if (!ownByCat.has(child.id)) ownByCat.set(child.id, []);
    }
  }

  const seenCats = new Set<number>();
  const seenParents = new Set<number>();
  for (const clip of clips) {
    seenCats.clear();
    seenParents.clear();
    for (const catId of clip.categoryIds) {
      if (!seenCats.has(catId)) {
        seenCats.add(catId);
        ownByCat.get(catId)?.push(clip.id);
      }
      const parents = memberToParents.get(catId);
      if (parents) {
        for (const parentId of parents) {
          if (!seenParents.has(parentId)) {
            seenParents.add(parentId);
            familyByParent.get(parentId)!.push(clip.id);
          }
        }
      }
    }
  }

  const lanes: Lane[] = [];
  for (const parent of categories) {
    const own = ownByCat.get(parent.id) ?? [];
    const inFamily = familyByParent.get(parent.id) ?? [];
    const ownSet = new Set(own);
    lanes.push({
      category: parent,
      parentId: null,
      ownClipIds: own,
      childClipIds: inFamily.filter((id) => !ownSet.has(id)),
      count: inFamily.length,
    });
    for (const child of parent.children ?? []) {
      const childOwn = ownByCat.get(child.id) ?? [];
      lanes.push({ category: child, parentId: parent.id, ownClipIds: childOwn, childClipIds: [], count: childOwn.length });
    }
  }
  return lanes;
}
