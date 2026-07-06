import {
  type CSSProperties,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DEFAULT_PRINT_ITEM_FONT_SIZE_PT,
  defaultPrintFit,
  MIN_PRINT_ITEM_FONT_SIZE_PT,
  type PrintFit,
} from "../../lib/printLayout";
import { type TodoList } from "../../types/todo";

type PrintSheetsProps = {
  lists: TodoList[];
};

export function PrintSheets({ lists }: PrintSheetsProps) {
  const [fits, setFits] = useState<Record<string, PrintFit>>(() =>
    Object.fromEntries(lists.map((list) => [list.id, defaultPrintFit()])),
  );
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pages = useMemo(() => chunkLists(lists, 4), [lists]);

  useLayoutEffect(() => {
    const nextFits: Record<string, PrintFit> = {};
    const root = rootRef.current;

    if (!root) {
      return;
    }

    for (const list of lists) {
      nextFits[list.id] = calculateFit(root, list.id);
    }

    setFits(nextFits);
  }, [lists]);

  return (
    <div className="print-root" ref={rootRef}>
      {pages.map((pageLists, pageIndex) => {
        const pageHasOverflow = pageLists.some((list) => fits[list.id]?.overflow);

        return (
          <section
            className={`print-page${pageHasOverflow ? " print-page-error" : ""}`}
            key={`page-${pageIndex}`}
          >
            <div className="print-divider print-divider-vertical" />
            <div className="print-divider print-divider-horizontal" />
            {Array.from({ length: 4 }).map((_, quadrantIndex) => {
              const list = pageLists[quadrantIndex];

              return (
                <div className="print-quadrant" key={quadrantIndex}>
                  {list ? <PrintList list={list} fit={fits[list.id] ?? defaultPrintFit()} /> : null}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

function PrintList({ fit, list }: { fit: PrintFit; list: TodoList }) {
  return (
    <article
      className={`print-list print-list-columns-${fit.columns}`}
      data-print-list-id={list.id}
      style={{ "--print-item-font-size": `${fit.fontSizePt}pt` } as CSSProperties}
    >
      <h2>{list.title.trim() || "Untitled List"}</h2>
      <div className="print-list-body">
        {list.items.map((item) => (
          <div
            className={`print-list-item${item.completed ? " print-list-item-completed" : ""}`}
            key={item.id}
          >
            <span className="print-check" aria-hidden="true">
              {item.completed ? "✓" : ""}
            </span>
            <span>{item.text}</span>
          </div>
        ))}
      </div>
    </article>
  );
}

function calculateFit(root: HTMLDivElement, listId: string): PrintFit {
  const listElement = root.querySelector<HTMLElement>(
    `[data-print-list-id="${listId}"]`,
  );

  if (!listElement) {
    return defaultPrintFit();
  }

  for (
    let fontSize = DEFAULT_PRINT_ITEM_FONT_SIZE_PT;
    fontSize >= MIN_PRINT_ITEM_FONT_SIZE_PT;
    fontSize -= 1
  ) {
    applyFit(listElement, { columns: 1, fontSizePt: fontSize, overflow: false });

    if (fitsInQuadrant(listElement)) {
      return { columns: 1, fontSizePt: fontSize, overflow: false };
    }
  }

  for (
    let fontSize = DEFAULT_PRINT_ITEM_FONT_SIZE_PT;
    fontSize >= MIN_PRINT_ITEM_FONT_SIZE_PT;
    fontSize -= 1
  ) {
    applyFit(listElement, { columns: 2, fontSizePt: fontSize, overflow: false });

    if (fitsInQuadrant(listElement)) {
      return { columns: 2, fontSizePt: fontSize, overflow: false };
    }
  }

  return { columns: 2, fontSizePt: MIN_PRINT_ITEM_FONT_SIZE_PT, overflow: true };
}

function applyFit(element: HTMLElement, fit: PrintFit) {
  element.classList.toggle("print-list-columns-1", fit.columns === 1);
  element.classList.toggle("print-list-columns-2", fit.columns === 2);
  element.style.setProperty("--print-item-font-size", `${fit.fontSizePt}pt`);
}

function fitsInQuadrant(element: HTMLElement) {
  const body = element.querySelector<HTMLElement>(".print-list-body");

  if (!body) {
    return true;
  }

  return body.scrollHeight <= body.clientHeight + 1;
}

function chunkLists(lists: TodoList[], size: number) {
  const chunks: TodoList[][] = [];

  for (let index = 0; index < lists.length; index += size) {
    chunks.push(lists.slice(index, index + size));
  }

  return chunks;
}
