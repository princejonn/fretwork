import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import { Box, IconButton, Stack } from "@mui/material";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

export interface SortableListItem {
  /** Stable id — the drag key. */
  id: string;
}

export interface SortableListProps<T extends SortableListItem> {
  items: T[];
  /** Called with the reordered array after a drag. */
  onReorder: (items: T[]) => void;
  /** Render one row's content (the drag handle is added automatically). */
  renderItem: (item: T) => ReactNode;
}

const Row = ({ id, children }: { id: string; children: ReactNode }) => {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });
  return (
    <Stack
      ref={setNodeRef}
      direction="row"
      spacing={1}
      sx={{
        alignItems: "center",
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : 1,
        bgcolor: "background.paper",
        borderRadius: 1,
        px: 1,
        py: 0.5,
      }}
    >
      <IconButton
        size="small"
        aria-label={t("a11y.dragReorder")}
        {...attributes}
        {...listeners}
        sx={{ cursor: "grab", touchAction: "none" }}
      >
        <DragIndicatorIcon fontSize="small" />
      </IconButton>
      <Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>
    </Stack>
  );
};

/** A drag-to-reorder vertical list (keyboard-accessible via the handle). Presentational — the caller
 *  owns the items + persists the new order via `onReorder`. Used for the settings instrument +
 *  author-priority lists. */
export function SortableList<T extends SortableListItem>({
  items,
  onReorder,
  renderItem,
}: SortableListProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((i) => i.id === active.id);
    const to = items.findIndex((i) => i.id === over.id);
    if (from !== -1 && to !== -1) onReorder(arrayMove(items, from, to));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
    >
      <SortableContext
        items={items.map((i) => i.id)}
        strategy={verticalListSortingStrategy}
      >
        <Stack spacing={0.5}>
          {items.map((item) => (
            <Row
              key={item.id}
              id={item.id}
            >
              {renderItem(item)}
            </Row>
          ))}
        </Stack>
      </SortableContext>
    </DndContext>
  );
}
