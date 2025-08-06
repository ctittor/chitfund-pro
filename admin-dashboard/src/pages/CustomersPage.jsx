import React, { useState, useEffect, useCallback } from "react";
import { adminAPI } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import {
  Box,
  Typography,
  TextField,
  MenuItem,
  Button,
  Stack,
  Dialog,
  DialogContent,
  DialogActions,
  DialogTitle,
} from "@mui/material";
import { DataGrid, GridToolbar } from "@mui/x-data-grid";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import IconButton from "@mui/material/IconButton";
import AddIcon from "@mui/icons-material/Add";
import toast from "react-hot-toast";
import ConfirmationDialog from "../components/ConfirmationDialog";

const customerStatusOptions = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

export default function CustomersPage() {
  const { role } = useAuth();

  // Data and loading
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);

  // Filters
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [chitNumberFilter, setChitNumberFilter] = useState("");

  // Dialog states for add/edit
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", chitNumber: "" });
  const [saving, setSaving] = useState(false);

  // Delete confirm
  const [deleteId, setDeleteId] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Load customers with filters and pagination
  const loadCustomers = useCallback(() => {
    setLoading(true);
    adminAPI
      .getCustomers({
        page: page + 1,
        limit: pageSize,
        search: searchText,
        status: statusFilter,
        chitNumber: chitNumberFilter,
      })
      .then((res) => {
        setCustomers(res.data.customers || []);
        setTotal(res.data.total || 0);
      })
      .catch(() => toast.error("Failed to load customers"))
      .finally(() => setLoading(false));
  }, [page, pageSize, searchText, statusFilter, chitNumberFilter]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    if (name === "searchText") setSearchText(value);
    else if (name === "statusFilter") setStatusFilter(value);
    else if (name === "chitNumberFilter") setChitNumberFilter(value);
    setPage(0);
  };

  const columns = [
    {
      field: "name",
      headerName: "Name",
      flex: 1,
      minWidth: 180,
    },
    {
      field: "email",
      headerName: "Email",
      flex: 1,
      minWidth: 200,
    },
    {
      field: "phone",
      headerName: "Phone",
      minWidth: 140,
    },
    {
      field: "chitNumber",
      headerName: "Chit Number",
      minWidth: 140,
    },
    {
      field: "status",
      headerName: "Status",
      minWidth: 120,
    },
    {
      field: "actions",
      headerName: "Actions",
      sortable: false,
      filterable: false,
      minWidth: 150,
      renderCell: (params) => (
        <Stack direction="row" spacing={1}>
          <IconButton
            aria-label="edit"
            size="small"
            onClick={() => {
              setEditingCustomer(params.row);
              setForm({
                name: params.row.name || "",
                email: params.row.email || "",
                phone: params.row.phone || "",
                chitNumber: params.row.chitNumber || "",
              });
              setDialogOpen(true);
            }}
          >
            <EditIcon />
          </IconButton>
          <IconButton
            aria-label="delete"
            size="small"
            disabled={role !== "SUPER_ADMIN"}
            onClick={() => {
              setDeleteId(params.row.id);
              setConfirmOpen(true);
            }}
          >
            <DeleteIcon color={role === "SUPER_ADMIN" ? "error" : "disabled"} />
          </IconButton>
        </Stack>
      ),
    },
  ];

  const handlePageChange = (newPage) => {
    setPage(newPage);
  };

  const handlePageSizeChange = (newSize) => {
    setPageSize(newSize);
    setPage(0);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error("Name and Phone are required.");
      return;
    }
    setSaving(true);
    try {
      if (editingCustomer) {
        await adminAPI.updateCustomer(editingCustomer.id, form);
        toast.success("Customer updated.");
      } else {
        await adminAPI.addCustomer(form);
        toast.success("Customer added.");
      }
      setDialogOpen(false);
      loadCustomers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save customer.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setConfirmOpen(false);
    if (!deleteId) return;
    if (role !== "SUPER_ADMIN") {
      toast.error("Only Super Admin can delete customers.");
      return;
    }
    try {
      await adminAPI.deleteCustomer(deleteId);
      toast.success("Customer deleted.");
      loadCustomers();
    } catch {
      toast.error("Failed to delete customer.");
    }
    setDeleteId(null);
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Customers
      </Typography>
      <Box
        sx={{
          mb: 2,
          display: "flex",
          flexWrap: "wrap",
          gap: 2,
          alignItems: "center",
        }}
      >
        <TextField
          label="Search"
          name="searchText"
          size="small"
          value={searchText}
          onChange={handleFilterChange}
          placeholder="Name, Phone, Email"
          sx={{ minWidth: 200 }}
        />
        <TextField
          label="Status"
          name="statusFilter"
          select
          size="small"
          value={statusFilter}
          onChange={handleFilterChange}
          sx={{ minWidth: 140 }}
        >
          {customerStatusOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Chit Number"
          name="chitNumberFilter"
          size="small"
          value={chitNumberFilter}
          onChange={handleFilterChange}
          placeholder="Filter by chit no."
          sx={{ minWidth: 140 }}
        />
        <Box sx={{ flexGrow: 1 }} />
        <Button variant="contained" onClick={() => {
          setEditingCustomer(null);
          setForm({ name: "", email: "", phone: "", chitNumber: "" });
          setDialogOpen(true);
        }} startIcon={<AddIcon />}>
          Add Customer
        </Button>
      </Box>

      <div style={{ height: 600, width: "100%" }}>
        <DataGrid
          rows={customers}
          columns={columns}
          pageSize={pageSize}
          rowsPerPageOptions={[10, 25, 50]}
          pagination
          paginationMode="server"
          sortingMode="server"
          filterMode="server"
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          rowCount={total}
          loading={loading}
          getRowId={(row) => row.id}
          components={{ Toolbar: GridToolbar }}
          disableSelectionOnClick
        />
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
        <form onSubmit={handleSave}>
          <DialogTitle>{editingCustomer ? "Edit Customer" : "Add Customer"}</DialogTitle>
          <DialogContent>
            <TextField
              fullWidth
              required
              margin="dense"
              label="Name"
              name="name"
              value={form.name}
              onChange={handleFormChange}
            />
            <TextField
              fullWidth
              margin="dense"
              label="Email"
              name="email"
              value={form.email}
              onChange={handleFormChange}
              type="email"
            />
            <TextField
              fullWidth
              required
              margin="dense"
              label="Phone"
              name="phone"
              value={form.phone}
              onChange={handleFormChange}
            />
            <TextField
              fullWidth
              margin="dense"
              label="Chit Number"
              name="chitNumber"
              value={form.chitNumber}
              onChange={handleFormChange}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        open={confirmOpen}
        title="Delete Customer"
        description="Are you sure you want to delete this customer? This action cannot be undone."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirmOpen(false)}
        loading={saving}
      />
    </Box>
  );
}
