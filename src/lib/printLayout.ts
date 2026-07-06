export type PrintFit = {
  columns: 1 | 2;
  fontSizePt: number;
  overflow: boolean;
};

export const DEFAULT_PRINT_ITEM_FONT_SIZE_PT = 13;
export const MIN_PRINT_ITEM_FONT_SIZE_PT = 10;

export function defaultPrintFit(): PrintFit {
  return {
    columns: 1,
    fontSizePt: DEFAULT_PRINT_ITEM_FONT_SIZE_PT,
    overflow: false,
  };
}
