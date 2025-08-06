import React, { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { Box, Button, Paper, TextField, Typography } from "@mui/material";

export default function LoginPage() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box display="flex" alignItems="center" justifyContent="center" minHeight="100vh" bgcolor="#f2f2f2">
      <Paper elevation={2} sx={{ p: 5, minWidth: 340 }}>
        <Typography variant="h5" gutterBottom>Admin Login</Typography>
        <form onSubmit={handleSubmit}>
          <TextField fullWidth margin="normal" label="Email" name="email" value={form.email} onChange={onChange} autoFocus required />
          <TextField fullWidth margin="normal" label="Password" name="password" type="password" value={form.password} onChange={onChange} required />
          <Button fullWidth type="submit" color="primary" variant="contained" sx={{ mt: 2 }} disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </Button>
        </form>
      </Paper>
    </Box>
  );
}
