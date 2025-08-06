import React, { useEffect, useState } from "react";
import { adminAPI } from "../services/api";
import toast from "react-hot-toast";
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  DialogActions,
  Stack,
} from "@mui/material";

export default function AdminUserManagementPage() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "ADMIN" });
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getAdmins();
      setAdmins(res.data);
    } catch {
      toast.error("Failed to load admins");
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditingAdmin(null);
    setForm({ name: "", email: "", role: "ADMIN" });
    setOpenDialog(true);
  };

  const openEdit = (admin) => {
    setEditingAdmin(admin);
    setForm({
      name: admin.name,
      email: admin.email,
      role: admin.role ?? "ADMIN",
    });
    setOpenDialog(true);
  };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const saveAdmin = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      toast.error("Name and Email are required");
      return;
    }
    setSaving(true);
    try {
      if (editingAdmin) {
        await adminAPI.updateAdmin(editingAdmin.id, form);
        toast.success("Admin updated");
      } else {
        await adminAPI.addAdmin(form);
        toast.success("Admin added");
      }
      setOpenDialog(false);
      loadAdmins();
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to save admin");
    } finally {
      setSaving(false);
    }
  };

  const deleteAdmin = async (id) => {
    if (!window.confirm("Are you sure you want to delete this admin?")) return;
    try {
      await adminAPI.deleteAdmin(id);
      toast.success("Admin deleted");
      setAdmins((prev) => prev.filter((a) => a.id !== id));
      if (editingAdmin?.id === id) setOpenDialog(false);
    } catch {
      toast.error("Failed to delete admin");
    }
  };

  return (
    <Box>
      <Typography variant="h4" mb={3}>
        Admin Users
      </Typography>

      <Button variant="contained" color="primary" onClick={openAdd} sx={{ mb: 2 }}>
        Add Admin
      </Button>

      <TableContainer component={Paper} sx={{ mb: 4 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Role</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4}>Loading admins...</TableCell>
              </TableRow>
            ) : admins.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4}>No admins found.</TableCell>
              </TableRow>
            ) : (
              admins.map(({ id, name, email, role }) => (
                <TableRow key={id} hover>
                  <TableCell>{name}</TableCell>
                  <TableCell>{email}</TableCell>
                  <TableCell>{role}</TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Button size="small" variant="outlined" onClick={() => openEdit({ id, name, email, role })}>
                        Edit
                      </Button>
                      <Button size="small" variant="outlined" color="error" onClick={() => deleteAdmin(id)}>
                        Delete
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="xs" fullWidth>
        <form onSubmit={saveAdmin}>
          <DialogTitle>{editingAdmin ? "Edit Admin" : "Add Admin"}</DialogTitle>
          <DialogContent>
            <TextField
              required
              label="Name"
              name="name"
              value={form.name}
              onChange={handleChange}
              fullWidth
              margin="dense"
            />
            <TextField
              required
              label="Email"
              name="email"
              value={form.email}
              onChange={handleChange}
              fullWidth
              margin="dense"
              type="email"
            />
            <TextField
              select
              label="Role"
              name="role"
              value={form.role}
              onChange={handleChange}
              fullWidth
              margin="dense"
            >
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </TextField>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
