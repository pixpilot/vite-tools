/** Turbopack only passes plain values to a loader, so a `RegExp` crosses as its parts. */
export type SerializedFilter = string | { source: string; flags: string };

export function serializeFilters(filters: (RegExp | string)[]): SerializedFilter[] {
  return filters.map((filter) =>
    typeof filter === 'string' ? filter : { source: filter.source, flags: filter.flags },
  );
}

export function deserializeFilters(filters: SerializedFilter[]): (RegExp | string)[] {
  return filters.map((filter) =>
    typeof filter === 'string' ? filter : new RegExp(filter.source, filter.flags),
  );
}
