import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { useTranslation } from "react-i18next";
import styles from "../styles/CategoryTag.module.css";
import { CategoryNode, categoryPath, parseIds } from "../utils/clipFilters";
import { DEFAULT_CATEGORY_COLOR } from "../utils/constants";

interface CategoryTagProps {
  /** The category's own colour: data, shown only in the square. */
  color: string;
  name: string;
  parentName?: string | null;
  onRemove?: () => void;
  removeLabel?: string;
  /** Show the name only; the full path stays in the tooltip and for screen readers. */
  compact?: boolean;
}

/** A category as an 8px square plus "Parent › Name" in the UI's text colour. */
export const CategoryTag: React.FC<CategoryTagProps> = ({
  color,
  name,
  parentName,
  onRemove,
  removeLabel,
  compact,
}) => (
  <span className={styles.tag} title={parentName ? `${parentName} › ${name}` : name}>
    <span className={styles.swatch} style={{ background: color }} aria-hidden="true" />
    {parentName && compact && <span className={styles.srOnly}>{parentName}, </span>}
    {parentName && !compact && (
      <>
        <span className={styles.parent}>{parentName}</span>
        <span className={styles.sep} aria-hidden="true">
          ›
        </span>
        <span className={styles.srOnly}>, </span>
      </>
    )}
    <span className={styles.name}>{name}</span>
    {onRemove && (
      <button type="button" className={styles.remove} onClick={onRemove} aria-label={removeLabel}>
        <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
      </button>
    )}
  </span>
);

interface ClipCategoryTagsProps {
  clip: { categories?: string | null };
  categories: CategoryNode[];
  /** Shown when the clip has no category. Defaults to a grey "No category" tag; null shows nothing. */
  empty?: React.ReactNode;
  /** Names only, for narrow columns. */
  compact?: boolean;
}

/** A clip's categories, parents before children, with a grey tag for a category that no longer exists. */
export const ClipCategoryTags: React.FC<ClipCategoryTagsProps> = ({ clip, categories, empty, compact }) => {
  const { t } = useTranslation();
  const order = new Map<number, number>();
  for (const parent of categories) {
    for (const node of [parent, ...(parent.children ?? [])]) {
      if (!order.has(node.id)) order.set(node.id, order.size);
    }
  }
  const rank = (id: number) => order.get(id) ?? Number.MAX_SAFE_INTEGER;
  const ids = parseIds(clip.categories).sort((a, b) => rank(a) - rank(b));

  if (ids.length === 0) {
    return (
      <>
        {empty === undefined ? (
          <CategoryTag color={DEFAULT_CATEGORY_COLOR} name={t("app.categories.noCategory")} />
        ) : (
          empty
        )}
      </>
    );
  }
  return (
    <>
      {ids.map((id, index) => {
        const path = categoryPath(categories, id);
        return path ? (
          <CategoryTag
            key={`${id}-${index}`}
            color={path.category.color || DEFAULT_CATEGORY_COLOR}
            name={path.category.name}
            parentName={path.parent?.name}
            compact={compact}
          />
        ) : (
          <CategoryTag
            key={`${id}-${index}`}
            color={DEFAULT_CATEGORY_COLOR}
            name={t("app.categories.unknownCategory")}
          />
        );
      })}
    </>
  );
};
