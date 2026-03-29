/**
 * Build Spring Data Page-shaped object for JSON parity.
 */
export function springPage(content, { number = 0, size = 20, totalElements }) {
  const totalPages = size > 0 ? Math.ceil(totalElements / size) : 0;
  return {
    content,
    totalElements,
    totalPages,
    size,
    number,
    numberOfElements: content.length,
    first: number === 0,
    last: number >= Math.max(0, totalPages - 1),
    empty: content.length === 0,
    sort: { sorted: false, unsorted: true, empty: true },
    pageable: {
      sort: { sorted: false, unsorted: true, empty: true },
      pageNumber: number,
      pageSize: size,
      offset: number * size,
      paged: true,
      unpaged: false,
    },
  };
}
