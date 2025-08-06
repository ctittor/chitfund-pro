import React, { useState, useMemo } from "react";
import {
  Box, Typography, Paper, Button, TextField, Grid, MenuItem
} from "@mui/material";
import { DataGrid, GridToolbar } from "@mui/x-data-grid";
import toast from "react-hot-toast";
import { adminAPI } from "../services/api";
import { useAuth } from "../hooks/useAuth";

const reportTypes = [
  { value: "auctions", label: "Auctions Report" },
  { value: "emis", label: "EMIs Report" },
  { value: "defaulters", label: "Defaulters Report" },
];

export default function ReportsPage() {
  const { role } = useAuth();
  const [loading, setLoading] = useState(false);

  // Filters used for report fetch/download
  const [filters, setFilters] = useState({
    reportType: "auctions",
    chitName: "",
    fromDate: "",
    toDate: "",
    status: ""
  });

  // Download handler
  const downloadReport = async () => {
    if (role !== "SUPER_ADMIN") {
      toast.error("Only Super Admin can download reports.");
      return;
    }
    setLoading(true);
    try {
      const params = {
        chitName: filters.chitName,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        status: filters.status
      };
      const res = await adminAPI.downloadReport(filters.reportType, params);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `${filters.reportType}_report_${Date.now()}.xlsx`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Report downloaded!");
    } catch {
      toast.error("Failed to download report");
    } finally {
      setLoading(false);
    }
  };

  // For demonstration, show filters that would be useful in a downloadable reports table
  // (This can be paired with a DataGrid listing past exports, if your system supports that.)
  return (
    <Paper sx={{ p: 4 }}>
      <Typography variant="h4" gutterBottom>Reports & Exports</Typography>
      <Box component="form" sx={{ mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={4} md={3}>
            <TextField
              select
              label="Report Type"
              name="reportType"
              value={filters.reportType}
              onChange={e => setFilters(f => ({ ...f, reportType: e.target.value }))}
              fullWidth
            >
              {reportTypes.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4} md={3}>
            <TextField
              label="Chit Name"
              name="chitName"
              value={filters.chitName}
              onChange={e => setFilters(f => ({ ...f, chitName: e.target.value }))}
              fullWidth
            />
          </Grid>
          <Grid item xs={12} sm={4} md={2}>
            <TextField
              label="Status"
              name="status"
              select
              value={filters.status}
              onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
              fullWidth
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="PAID">Paid</MenuItem>
              <MenuItem value="PENDING">Pending</MenuItem>
              <MenuItem value="MISSED">Missed</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4} md={2}>
            <TextField
              label="From"
              name="fromDate"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={filters.fromDate}
              onChange={e => setFilters(f => ({ ...f, fromDate: e.target.value }))}
              fullWidth
            />
          </Grid>
          <Grid item xs={12} sm={4} md={2}>
            <TextField
              label="To"
              name="toDate"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={filters.toDate}
              onChange={e => setFilters(f => ({ ...f, toDate: e.target.value }))}
              fullWidth
            />
          </Grid>
        </Grid>
      </Box>

      <Button
        variant="contained"
        disabled={loading || role !== "SUPER_ADMIN"}
        onClick={downloadReport}
        sx={{ mb: 2 }}
      >
        {loading ? "Downloading..." : "Download Report"}
      </Button>
      {role !== "SUPER_ADMIN" && (
        <Typography color="error" variant="body2" mt={2}>
          Only Super Admin can download reports.
        </Typography>
      )}
    </Paper>
  );
}
