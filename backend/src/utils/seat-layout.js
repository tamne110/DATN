const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const getRowLabel = (rowIndex) => {
  let current = rowIndex + 1;
  let label = '';

  while (current > 0) {
    const remainder = (current - 1) % 26;
    label = `${ALPHABET[remainder]}${label}`;
    current = Math.floor((current - 1) / 26);
  }

  return label;
};

const inRange = (value, fromColumn, toColumn) => value >= fromColumn && value <= toColumn;

export const generateSeatMatrix = ({ totalRows, totalColumns, seatLayoutRules = {} }) => {
  const vipRows = new Set((seatLayoutRules.vipRows || []).map((row) => String(row).toUpperCase()));
  const vipRanges = (seatLayoutRules.vipRanges || []).map((item) => ({
    rowLabel: String(item.rowLabel).toUpperCase(),
    fromColumn: Number(item.fromColumn),
    toColumn: Number(item.toColumn),
  }));
  const coupleRanges = (seatLayoutRules.coupleRanges || []).map((item) => ({
    rowLabel: String(item.rowLabel).toUpperCase(),
    fromColumn: Number(item.fromColumn),
    toColumn: Number(item.toColumn),
  }));

  const seats = [];

  for (let rowIndex = 0; rowIndex < totalRows; rowIndex += 1) {
    const rowLabel = getRowLabel(rowIndex);

    for (let columnNumber = 1; columnNumber <= totalColumns; columnNumber += 1) {
      let seatType = 'STANDARD';

      if (vipRows.has(rowLabel) || vipRanges.some((item) => item.rowLabel === rowLabel && inRange(columnNumber, item.fromColumn, item.toColumn))) {
        seatType = 'VIP';
      }

      if (coupleRanges.some((item) => item.rowLabel === rowLabel && inRange(columnNumber, item.fromColumn, item.toColumn))) {
        seatType = 'COUPLE';
      }

      seats.push({
        rowLabel,
        columnNumber,
        seatNumber: `${rowLabel}${columnNumber}`,
        seatType,
        status: 'ACTIVE',
      });
    }
  }

  return seats;
};
