import React from "react";
import { Box, Typography, Button } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" minHeight="70vh">
      <Typography variant="h1" color="error" fontWeight={700}>404</Typography>
      <Typography variant="h5" mb={2}>Page Not Found</Typography>
      <Button variant="contained" onClick={() => navigate("/")}>Go to Dashboard</Button>
    </Box>
  );
}
