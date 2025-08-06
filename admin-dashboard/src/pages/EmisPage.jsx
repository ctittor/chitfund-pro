import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  Typography,
  Button,
  TextField,
  MenuItem,
  Grid,
} from "@mui/material";
import { DataGrid, GridToolbar } from "@mui/x-data-grid";
import toast from "react-hot-toast";
import { adminAPI } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import ConfirmationDialog from "../components/ConfirmationDialog";

const statusOptions = [
  { value: "", label: "All" },
  { value: "PAID", label: "Paid" },
  { value: "PENDING", label: "Pending" },
  { value: "MISSED", label: "Missed" },
];

export default function EmisPage() {
  const { role } = useAuth();
  const [emis, setEmis] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);

  // Advanced filters
  const [filters, setFilters] = useState({
    chitName: "",
    customerName: "",
    status: "",
    fromDate: "",
    toDate: "",
  });

  // Confirmation dialog state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [markPaidId, setMarkPaidId] = useState(null);
  const [updating, setUpdating] = useState(false);

  // Data fetch with filters and pagination
  const fetchEmis = useCallback(() => {
    setLoading(true);
    adminAPI
      .getEmis({
        page: page + 1,
        limit: pageSize,
        chitName: filters.chitName,
        customerName: filters.customerName,
        status: filters.status,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
      })
      .then((res) => {
        setEmis(res.data.emis || []);
        setTotal(res.data.total || 0);
      })
      .catch(() => toast.error("Failed to load EMI records"))
      .finally(() => setLoading(false));
  }, [page, pageSize, filters]);

  useEffect(() => {
    fetchEmis();
  }, [fetchEmis]);

  // Table columns
  const columns = [
    { field: "customerName", headerName: "Customer", flex: 1, minWidth: 170, valueGetter: ({ row }) => row.customer?.name || "" },
    { field: "chitName", headerName: "Chit", minWidth: 150, valueGetter: ({ row }) => row.chit?.name || "" },
    { field: "amount", headerName: "Amount", minWidth: 100, valueFormatter: ({ value }) => `₹${value.toFixed(2)}` },
    { field: "dueDate", headerName: "Due Date", minWidth: 140, valueFormatter: ({ value }) => value ? new Date(value).toLocaleDateString() : "" },
    { field: "status", headerName: "Status", minWidth: 110 },
    {
      field: "actions",
      headerName: "Actions",
      minWidth: 130,
      sortable: false,
      filterable: false,
      renderCell: ({ row }) => (
        row.status !== "PAID" && role === "SUPER_ADMIN" ? (
          <Button
            variant="contained"
            size="small"
            color="success"
            onClick={() => {
              setMarkPaidId(row.id);
              setConfirmOpen(true);
            }}
          >
            Mark Paid
          </Button>
        ) : (
          "-"
        )
      ),
    },
  ];

  // Filter change handler
  const handleFilterChange = (e) => {
    setFilters((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    setPage(0);
  };

  // Mark as paid handler
  const handleMarkPaid = async () => {
    setUpdating(true);
    try {
      await adminAPI.markEmiPaid(markPaidId);
      toast.success("EMI marked as paid.");
      fetchEmis();
    } catch {
      toast.error("Failed to update EMI.");
    } finally {
      setConfirmOpen(false);
      setMarkPaidId(null);
      setUpdating(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        EMI Management
      </Typography>
      <Box component="form" sx={{ mb: 2, bgcolor: "white", p: 2, borderRadius: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={3}>
            <TextField
              name="chitName"
              label="Chit Name"
              value={filters.chitName}
              size="small"
              fullWidth
              onChange={handleFilterChange}
              placeholder="Chit"
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              name="customerName"
              label="Customer"
              value={filters.customerName}
              size="small"
              fullWidth
              onChange={handleFilterChange}
              placeholder="Customer"
            />
          </Grid>
          <Grid item xs={12} md={2}>
            <TextField
              name="status"
              label="Status"
              select
              size="small"
              value={filters.status}
              fullWidth
              onChange={handleFilterChange}
            >
              {statusOptions.map((s) => (
                <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} md={2}>
            <TextField
              name="fromDate"
              label="From"
              type="date"
              InputLabelProps={{ shrink: true }}
              size="small"
              fullWidth
              value={filters.fromDate}
              onChange={handleFilterChange}
            />
          </Grid>
          <Grid item xs={12} md={2}>
            <TextField
              name="toDate"
              label="To"
              type="date"
              InputLabelProps={{ shrink: true }}
              size="small"
              fullWidth
              value={filters.toDate}
              onChange={handleFilterChange}
            />
          </Grid>
        </Grid>
      </Box>
      <div style={{ height: 600, width: "100%" }}>
        <DataGrid
          rows={emis}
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
          getRowId={(row) => row.id}
          components={{ Toolbar: GridToolbar }}
          filterMode="server"
          sx={{ bgcolor: "#fff", borderRadius: 2 }}
        />
      </div>
      <ConfirmationDialog
        open={confirmOpen}
        title="Mark EMI as Paid"
        description="Are you sure you want to mark this EMI as paid?"
        onConfirm={handleMarkPaid}
        onCancel={() => setConfirmOpen(false)}
        loading={updating}
      />
    </Box>
  );
}
