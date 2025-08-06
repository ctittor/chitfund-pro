import React, { useEffect, useState, useCallback } from 'react';
import { adminAPI } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import {
  Box,
  Typography,
  Button,
  TextField,
  MenuItem,
  Stack,
} from '@mui/material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import toast from 'react-hot-toast';

const statusOptions = [
  { value: '', label: 'All' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'RUNNING', label: 'Running' },
  { value: 'COMPLETED', label: 'Completed' },
];

export default function AuctionManagementPage() {
  const { role } = useAuth();

  const [auctions, setAuctions] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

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
      dateTo: filters.dateTo,
    })
    .then(res => {
      setAuctions(res.data.auctions || []);
      setTotal(res.data.total || 0);
    })
    .catch(() => toast.error('Failed to load auctions'))
    .finally(() => setLoading(false));
  }, [page, pageSize, filters]);

  useEffect(() => { fetchAuctions(); }, [fetchAuctions]);

  const handleFilterChange = (e) => {
    setFilters(f => ({ ...f, [e.target.name]: e.target.value }));
    setPage(0);
  };

  const startAuction = async (id) => {
    try {
      await adminAPI.startAuction(id);
      toast.success('Auction started');
      fetchAuctions();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to start auction');
    }
  };

  const closeAuction = async (id) => {
    try {
      await adminAPI.closeAuction(id);
      toast.success('Auction ended');
      fetchAuctions();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to end auction');
    }
  };

  const columns = [
    {
      field: 'chitName',
      headerName: 'Chit',
      minWidth: 180,
      valueGetter: ({ row }) => row.chit?.name || '',
      flex: 1,
    },
    {
      field: 'auctionDate',
      headerName: 'Auction Date',
      minWidth: 180,
      valueGetter: ({ value }) => value ? new Date(value).toLocaleString() : '',
    },
    {
      field: 'status',
      headerName: 'Status',
      minWidth: 120,
    },
    {
      field: 'actions',
      headerName: 'Actions',
      minWidth: 180,
      sortable: false,
      filterable: false,
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={1}>
          {(role === 'SUPER_ADMIN' || role === 'ADMIN') && row.status === 'SCHEDULED' && (
            <Button
              variant="contained"
              color="success"
              size="small"
              onClick={() => startAuction(row.id)}
            >
              Start
            </Button>
          )}
          {(role === 'SUPER_ADMIN' || role === 'ADMIN') && row.status === 'RUNNING' && (
            <Button
              variant="contained"
              color="error"
              size="small"
              onClick={() => closeAuction(row.id)}
            >
              End
            </Button>
          )}
          {row.status === 'COMPLETED' && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              Completed
            </Typography>
          )}
        </Stack>
      ),
    },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Auction Management
      </Typography>
      <Box sx={{ mb: 2, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
        <TextField
          label="Chit Name"
          name="chitName"
          size="small"
          value={filters.chitName}
          onChange={handleFilterChange}
          placeholder="Filter by chit"
          sx={{ minWidth: 180 }}
        />
        <TextField
          select
          label="Status"
          name="status"
          size="small"
          value={filters.status}
          onChange={handleFilterChange}
          sx={{ minWidth: 140 }}
        >
          {statusOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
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
          sx={{ minWidth: 140 }}
        />
        <TextField
          label="Date To"
          name="dateTo"
          type="date"
          InputLabelProps={{ shrink: true }}
          size="small"
          value={filters.dateTo}
          onChange={handleFilterChange}
          sx={{ minWidth: 140 }}
        />
      </Box>
      <div style={{ height: 600, width: '100%' }}>
        <DataGrid
          rows={auctions}
          columns={columns}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          pagination
          paginationMode="server"
          rowsPerPageOptions={[10, 25, 50]}
          rowCount={total}
          loading={loading}
          getRowId={(row) => row.id}
          components={{ Toolbar: GridToolbar }}
          filterMode="server"
          sx={{ bgcolor: '#fff', borderRadius: 2 }}
        />
      </div>
    </Box>
  );
}
