import React, { useState, useEffect, useCallback } from "react";
import { adminAPI } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import {
  Box,
  Typography,
  Button,
  TextField,
  MenuItem,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import { DataGrid, GridToolbar } from "@mui/x-data-grid";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import IconButton from "@mui/material/IconButton";
import AddIcon from "@mui/icons-material/Add";
import toast from "react-hot-toast";
import ConfirmationDialog from "../components/ConfirmationDialog";

export default function ChitsPage() {
  const { role } = useAuth();

  const [chits, setChits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);

  const [search, setSearch] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingChit, setEditingChit] = useState(null);
  const [form, setForm] = useState({
    name: "",
    totalAmount: "",
    duration: "",
    installment: "",
  });
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const fetchData = useCallback(() => {
    setLoading(true);
    adminAPI
      .getChits({
        page: page + 1,
        limit: pageSize,
        search,
      })
      .then((res) => {
        setChits(res.data.chits || []);
        setTotal(res.data.total || 0);
      })
      .catch(() => toast.error("Failed to load chit schemes."))
      .finally(() => setLoading(false));
  }, [page, pageSize, search]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const columns = [
    { field: "name", headerName: "Name", flex: 1, minWidth: 180 },
    {
      field: "totalAmount",
      headerName: "Total Amount",
      minWidth: 140,
      valueFormatter: ({ value }) => (value ? `₹${Number(value).toLocaleString()}` : ""),
    },
    { field: "duration", headerName: "Duration (Months)", minWidth: 120 },
    {
      field: "installment",
      headerName: "Installment",
      minWidth: 140,
      valueFormatter: ({ value }) => (value ? `₹${Number(value).toLocaleString()}` : ""),
    },
    {
      field: "actions",
      headerName: "Actions",
      minWidth: 160,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Stack direction="row" spacing={1}>
          <IconButton
            size="small"
            aria-label="Edit"
            onClick={() => {
              setEditingChit(params.row);
              setForm({
                name: params.row.name || "",
                totalAmount: params.row.totalAmount || "",
                duration: params.row.duration || "",
                installment: params.row.installment || "",
              });
              setDialogOpen(true);
            }}
          >
            <EditIcon />
          </IconButton>
          <IconButton
            size="small"
            aria-label="Delete"
            onClick={() => {
              setDeleteId(params.row.id);
              setConfirmOpen(true);
            }}
            disabled={role !== "SUPER_ADMIN"}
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
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name || !form.totalAmount || !form.duration || !form.installment) {
      toast.error("All fields are required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        totalAmount: parseFloat(form.totalAmount),
        duration: parseInt(form.duration),
        installment: parseFloat(form.installment),
      };
      if (editingChit) {
        await adminAPI.updateChit(editingChit.id, payload);
        toast.success("Chit scheme updated.");
      } else {
        await adminAPI.addChit(payload);
        toast.success("Chit scheme added.");
      }
      setDialogOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save chit scheme.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setConfirmOpen(false);
    if (role !== "SUPER_ADMIN") {
      toast.error("Only Super Admin can delete chit schemes.");
      return;
    }
    try {
      await adminAPI.deleteChit(deleteId);
      toast.success("Chit scheme deleted.");
      setDeleteId(null);
      fetchData();
    } catch {
      toast.error("Failed to delete chit scheme.");
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Chit Schemes
      </Typography>

      <Box
        sx={{
          mb: 2,
          display: "flex",
          gap: 2,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <TextField
          size="small"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          placeholder="Search chit schemes"
          sx={{ minWidth: 200 }}
        />
        <Box sx={{ flexGrow: 1 }} />
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => {
            setEditingChit(null);
            setForm({ name: "", totalAmount: "", duration: "", installment: "" });
            setDialogOpen(true);
          }}
        >
          Add Chit
        </Button>
      </Box>

      <div style={{ height: 600, width: "100%" }}>
        <DataGrid
          rows={chits}
          columns={columns}
          rowCount={total}
          page={page}
          pageSize={pageSize}
          pagination
          paginationMode="server"
          sortingMode="server"
          filterMode="server"
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          loading={loading}
          rowsPerPageOptions={[10, 25, 50]}
          components={{ Toolbar: GridToolbar }}
          getRowId={(row) => row.id}
        />
      </div>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
        <form onSubmit={handleSave}>
          <DialogTitle>{editingChit ? "Edit Chit Scheme" : "Add Chit Scheme"}</DialogTitle>
          <DialogContent>
            <TextField
              required
              fullWidth
              margin="dense"
              label="Name"
              name="name"
              value={form.name}
              onChange={handleFormChange}
            />
            <TextField
              required
              fullWidth
              margin="dense"
              label="Total Amount"
              name="totalAmount"
              type="number"
              inputProps={{ min: 0, step: 0.01 }}
              value={form.totalAmount}
              onChange={handleFormChange}
            />
            <TextField
              required
              fullWidth
              margin="dense"
              label="Duration (Months)"
              name="duration"
              type="number"
              inputProps={{ min: 1 }}
              value={form.duration}
              onChange={handleFormChange}
            />
            <TextField
              required
              fullWidth
              margin="dense"
              label="Installment"
              name="installment"
              type="number"
              inputProps={{ min: 0, step: 0.01 }}
              value={form.installment}
              onChange={handleFormChange}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving} variant="contained">
              {saving ? "Saving..." : "Save"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <ConfirmationDialog
        open={confirmOpen}
        title="Delete Chit Scheme"
        description="Are you sure you want to delete this chit scheme? This action cannot be undone."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirmOpen(false)}
        loading={saving}
      />
    </Box>
  );
}
