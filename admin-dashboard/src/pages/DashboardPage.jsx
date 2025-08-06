import React, { useEffect, useState } from "react";
import { Box, Paper, Typography, Grid } from "@mui/material";
import { adminAPI } from "../services/api";

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getDashboardStats?.().then((res) => setStats(res.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Dashboard</Typography>
      <Grid container spacing={3}>
        <Grid item xs={12} md={3}><StatsCard label="Customers" value={stats?.customers ?? "--"} loading={loading}/></Grid>
        <Grid item xs={12} md={3}><StatsCard label="Chits" value={stats?.chits ?? "--"} loading={loading}/></Grid>
        <Grid item xs={12} md={3}><StatsCard label="EMIs (Pending)" value={stats?.emisPending ?? "--"} loading={loading}/></Grid>
        <Grid item xs={12} md={3}><StatsCard label="Running Auctions" value={stats?.auctionsRunning ?? "--"} loading={loading}/></Grid>
      </Grid>
      <Paper sx={{ p: 4, mt: 4 }}>
        <Typography variant="body1" color="text.secondary">
          Welcome to the admin dashboard. Use the menu to manage chits, auctions, EMIs, and customers.
        </Typography>
      </Paper>
    </Box>
  );
}

function StatsCard({ label, value, loading }) {
  return (
    <Paper sx={{ p: 3, textAlign: "center" }}>
      <Typography variant="h6">{label}</Typography>
      <Typography variant="h4" sx={{ mt: 1, color: "primary.main", fontWeight: 600 }}>
        {loading ? "..." : value}
      </Typography>
    </Paper>
  );
}
