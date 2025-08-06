import React from "react";
import { Box, AppBar, Toolbar, Typography, Button } from "@mui/material";
import Sidebar from "./Sidebar";
import { useAuth } from "../hooks/useAuth";

export default function Layout({ children }) {
  const { user, logout } = useAuth();

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      {/* Top App Bar */}
      <AppBar position="fixed" color="primary" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Chit Fund Admin Dashboard
          </Typography>
          {user && (
            <>
              <Typography sx={{ mr: 2 }}>
                {user.name} ({user.role})
              </Typography>
              <Button color="inherit" onClick={logout}>
                Logout
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          mt: 8, // AppBar height offset
          ml: 28, // Sidebar width offset; adjust if sidebar width changes
          bgcolor: "background.default",
          minHeight: "calc(100vh - 64px)", // assuming appbar height 64px
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
