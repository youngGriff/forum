export const buildSearchDateRange = (input: {
  dateFrom?: string;
  dateTo?: string;
}): { dateFrom?: Date; dateTo?: Date } => {
  const dateFrom = input.dateFrom ? new Date(`${input.dateFrom}T00:00:00.000Z`) : undefined;
  const dateTo = input.dateTo ? new Date(`${input.dateTo}T23:59:59.999Z`) : undefined;

  return { dateFrom, dateTo };
};
