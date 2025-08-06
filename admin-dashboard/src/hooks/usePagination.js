import { useState } from "react";

export default function usePagination(defaultRowsPerPage = 10) {
  const [page, setPage] = useState(0);
  const [rowsPerPage] = useState(defaultRowsPerPage);

  const handleChangePage = (_, newPage) => {
    setPage(newPage);
  };

  return {
    page,
    rowsPerPage,
    handleChangePage
  };
}
