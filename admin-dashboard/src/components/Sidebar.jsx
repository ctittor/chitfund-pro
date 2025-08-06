import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Drawer, List, ListItemButton, ListItemText, Toolbar, Box, Typography } from "@mui/material";

const menu = [
  { label: "Dashboard", path: "/" },
  { label: "Customers", path: "/customers" },
  { label: "Chits", path: "/chits" },
  { label: "Auctions", path: "/auctions" },
  { label: "EMIs", path: "/emis" },
  { label: "Reports", path: "/reports" }
];
const superAdminMenu = [
  { label: "Admin Users", path: "/admins" },
  { label: "Notifications", path: "/notifications" },
];

export default function Sidebar() {
  const location = useLocation();
  const { role } = useAuth();
  // Build menu items based on role
  const items = role === "SUPER_ADMIN" ? [...menu, ...superAdminMenu] : menu;

  return (
    <Drawer variant="permanent" sx={{ width: 220, [`& .MuiDrawer-paper`]: { width: 220, boxSizing: "border-box" } }}>
      <Toolbar />
      <Box sx={{ px: 2, mt: 2 }}>
        <Typography variant="h6" gutterBottom>ChitFund Admin</Typography>
      </Box>
      <List>
        {items.map(({ label, path }) => (
          <ListItemButton
            key={path}
            component={Link}
            to={path}
            selected={location.pathname.startsWith(path)}
          >
            <ListItemText primary={label} />
          </ListItemButton>
        ))}
        <ListItemButton component={Link} to="/profile">
          <ListItemText primary="My Profile" />
        </ListItemButton>
      </List>
    </Drawer>
  );
}
