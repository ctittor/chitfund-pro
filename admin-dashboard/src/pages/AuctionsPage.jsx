import React, { useEffect, useState, useCallback } from "react";
import { adminAPI } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import {
  Box, Typography, Button, TextField, MenuItem, Stack
} from "@mui/material";
import { DataGrid, GridToolbar } from "@mui/x-data-grid";
import toast from "react-hot-toast";

const statusOptions = [
  { value: "", label: "All" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "RUNNING", label: "Running" },
  { value: "COMPLETED", label: "Completed" },
];

export default function AuctionsPage() {
  const { role } = useAuth();

  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);

  const [filters, setFilters] = useState({
    chitName: '',
    status: '',
    dateFrom: '',
    dateTo: '',
  });

  const fetchAuctions = useCallback(() => {
    setLoading(true);
    adminAPI.getAuctions({
      page: page + 1,
      limit: pageSize,
      chitName: filters.chitName,
      status: filters.status,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo
    })
    .then(res => {
      setAuctions(res.data.auctions || []);
      setTotal(res.data.total || 0);
    })
    .catch(() => toast.error("Failed to load auctions"))
    .finally(() => setLoading(false));
  }, [page, pageSize, filters]);

  useEffect(() => { fetchAuctions(); }, [fetchAuctions]);

  const handleFilterChange = (e) => {
    setFilters(f => ({ ...f, [e.target.name]: e.target.value }));
    setPage(0);
  };

  const startAuction = async (id) => {
    try { await adminAPI.startAuction(id); toast.success("Auction started"); fetchAuctions(); }
    catch (e) { toast.error(e.response?.data?.message || "Failed to start auction"); }
  };

  const closeAuction = async (id) => {
    try { await adminAPI.closeAuction(id); toast.success("Auction ended"); fetchAuctions(); }
    catch (e) { toast.error(e.response?.data?.message || "Failed to end auction"); }
  };

  const columns = [
    {
      field: "chitName",
      headerName: "Chit",
      minWidth: 180,
      valueGetter: ({ row }) => row.chit?.name || ""
    },
    {
      field: "auctionDate",
      headerName: "Auction Date",
      minWidth: 180,
      valueGetter: ({ value }) => value ? new Date(value).toLocaleString() : ""
    },
    { field: "status", headerName: "Status", minWidth: 120 },
    {
      field: "actions",
      headerName: "Actions",
      sortable: false,
      filterable: false,
      minWidth: 200,
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={1}>
          {row.status === "SCHEDULED" && (
            <Button variant="contained" color="success" size="small"
              disabled={role !== "SUPER_ADMIN" && role !== "ADMIN"}
              onClick={() => startAuction(row.id)}
            >Start</Button>
          )}
          {row.status === "RUNNING" && (
            <Button variant="contained" color="error" size="small"
              disabled={role !== "SUPER_ADMIN" && role !== "ADMIN"}
              onClick={() => closeAuction(row.id)}
            >End</Button>
          )}
        </Stack>
      ),
    },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Auctions</Typography>
      <Box sx={{ mb: 2, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          label="Chit Name"
          name="chitName"
          size="small"
          value={filters.chitName}
          onChange={handleFilterChange}
        />
        <TextField
          label="Status"
          name="status"
          select
          size="small"
          value={filters.status}
          onChange={handleFilterChange}
          sx={{ minWidth: 140 }}
        >
          {statusOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
          ))}
        </TextField>
        <TextField
          label="Date From"
          name="dateFrom"
          type="date"
          InputLabelProps={{ shrink: true }}
          size="small"
          value={filters.dateFrom}
          onChange={handleFilterChange}
        />
        <TextField
          label="Date To"
          name="dateTo"
          type="date"
          InputLabelProps={{ shrink: true }}
          size="small"
          value={filters.dateTo}
          onChange={handleFilterChange}
        />
      </Box>
      <div style={{ height: 600, width: "100%" }}>
        <DataGrid
          rows={auctions}
          columns={columns}
          page={page}
          pageSize={pageSize}
          pagination
          paginationMode="server"
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          rowsPerPageOptions={[10, 25, 50]}
          rowCount={total}
          loading={loading}
          getRowId={row => row.id}
          components={{ Toolbar: GridToolbar }}
          filterMode="server"
          sx={{ bgcolor: "#fff", borderRadius: 2 }}
        />
      </div>
    </Box>
  );
}
