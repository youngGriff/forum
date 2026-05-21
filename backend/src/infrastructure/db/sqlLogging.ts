const compactWhitespace = (value: string): string => value.replace(/\s+/g, ' ').trim();

const stringifySqlParam = (value: unknown): string => {
  if (value === null) {
    return 'null';
  }

  if (value === undefined) {
    return 'undefined';
  }

  if (typeof value === 'string') {
    const compact = compactWhitespace(value);
    const truncated = compact.length > 80 ? `${compact.slice(0, 77)}...` : compact;
    return JSON.stringify(truncated);
  }

  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return String(value);
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Buffer.isBuffer(value)) {
    return `<Buffer length=${value.length}>`;
  }

  if (Array.isArray(value)) {
    const preview = value
      .slice(0, 5)
      .map((item) => stringifySqlParam(item))
      .join(', ');
    return value.length > 5 ? `[${preview}, ...]` : `[${preview}]`;
  }

  if (typeof value === 'object') {
    const serialized = compactWhitespace(JSON.stringify(value));
    return serialized.length > 120 ? `${serialized.slice(0, 117)}...` : serialized;
  }

  return String(value);
};

export const formatSqlLogLine = (
  connection: number,
  query: string,
  parameters: unknown[],
): string => {
  const compactQuery = compactWhitespace(query);
  const formattedParams = parameters.map((parameter) => stringifySqlParam(parameter)).join(', ');
  const paramsSuffix = formattedParams ? ` | params: [${formattedParams}]` : '';
  return `SQL [conn ${connection}] ${compactQuery}${paramsSuffix}`;
};

export const formatSqlQuery = (query: string): string => compactWhitespace(query);
