const pad = (n) => String(n).padStart(2, '0');
/** Local-date ISO (yyyy-mm-dd). */
export const toIsoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Map a report preset id to { startDate, endDate } (inclusive, yyyy-mm-dd). */
export const getPresetRange = (preset, now = new Date()) => {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  switch (preset) {
    case 'today':
      return { startDate: toIsoDate(today), endDate: toIsoDate(today) };
    case 'yesterday': {
      const y = addDays(today, -1);
      return { startDate: toIsoDate(y), endDate: toIsoDate(y) };
    }
    case 'last7':
      return { startDate: toIsoDate(addDays(today, -6)), endDate: toIsoDate(today) };
    case 'lastMonth': {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const end = new Date(today.getFullYear(), today.getMonth(), 0);
      return { startDate: toIsoDate(start), endDate: toIsoDate(end) };
    }
    case 'thisMonth':
    default:
      return {
        startDate: toIsoDate(new Date(today.getFullYear(), today.getMonth(), 1)),
        endDate: toIsoDate(today),
      };
  }
};
