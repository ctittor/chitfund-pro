import React, { useEffect, useState } from "react";
import { notificationAPI } from "../services/api";
import toast from "react-hot-toast";
import { Box, Typography, TextField, Select, MenuItem, Button, TableContainer, Table, TableBody, TableCell, TableHead, TableRow, Paper } from "@mui/material";

export default function NotificationsManagementPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [type, setType] = useState("info");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await notificationAPI.getAll();
      setNotifications(res.data);
    } catch {
      toast.error("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  };

  const sendNotification = async () => {
    if (!message.trim()) {
      toast.error("Message cannot be empty");
      return;
    }
    setSending(true);
    try {
      await notificationAPI.sendNotification({ message, type });
      toast.success("Notification sent");
      setMessage("");
      fetchNotifications();
    } catch {
      toast.error("Failed to send notification");
    } finally {
      setSending(false);
    }
  };

  const deleteNotification = async (id) => {
    if (!window.confirm("Delete this notification?")) return;
    try {
      await notificationAPI.delete(id);
      toast.success("Notification deleted");
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch {
      toast.error("Failed to delete notification");
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Notifications</Typography>
      <Box sx={{ mb: 4 }}>
        <TextField
          label="Message"
          multiline
          rows={3}
          fullWidth
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <Select
          value={type}
          onChange={(e) => setType(e.target.value)}
          sx={{ mt: 2, width: 120 }}
        >
          <MenuItem value="info">Info</MenuItem>
          <MenuItem value="warning">Warning</MenuItem>
          <MenuItem value="error">Error</MenuItem>
        </Select>
        <Button
          variant="contained"
          sx={{ ml: 2, mt: 2 }}
          disabled={sending}
          onClick={sendNotification}
        >
          Send
        </Button>
      </Box>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Message</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Date</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={4}>Loading...</TableCell></TableRow>
            ) : notifications.length === 0 ? (
              <TableRow><TableCell colSpan={4}>No notifications found.</TableCell></TableRow>
            ) : notifications.map(({ id, message, type, createdAt }) => (
              <TableRow key={id} hover>
                <TableCell>{message}</TableCell>
                <TableCell>{type}</TableCell>
                <TableCell>{new Date(createdAt).toLocaleString()}</TableCell>
                <TableCell align="right">
                  <Button color="error" size="small" onClick={() => deleteNotification(id)}>
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
