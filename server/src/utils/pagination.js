export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

function parsePositiveInteger(rawValue, fieldName) {
  const str = String(rawValue).trim();
  if (!/^\d+$/.test(str)) {
    return {
      error: `${fieldName} must be a positive integer`,
    };
  }

  const parsed = Number(str);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return {
      error: `${fieldName} must be a positive integer`,
    };
  }

  return { value: parsed };
}

/**
 * Parses and validates `page` and `limit` query parameters.
 * Caps `limit` at MAX_LIMIT (100) and rejects invalid values with HTTP 400.
 */
export function parsePagination(
  query = {},
  {
    defaultPage = DEFAULT_PAGE,
    defaultLimit = DEFAULT_LIMIT,
    maxLimit = MAX_LIMIT,
  } = {}
) {
  let page = defaultPage;
  let limit = defaultLimit;

  if (query.page !== undefined) {
    const parsedPage = parsePositiveInteger(query.page, 'page');
    if (parsedPage.error) {
      return { error: parsedPage.error };
    }
    page = parsedPage.value;
  }

  if (query.limit !== undefined) {
    const parsedLimit = parsePositiveInteger(query.limit, 'limit');
    if (parsedLimit.error) {
      return { error: parsedLimit.error };
    }
    limit = Math.min(parsedLimit.value, maxLimit);
  }

  const skip = (page - 1) * limit;
  const take = limit;

  return {
    page,
    limit,
    skip,
    take,
  };
}

/**
 * Builds standardized pagination metadata from total record count.
 */
export function buildPaginationMeta({ page, limit, total }) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1 && totalPages > 0,
  };
}
