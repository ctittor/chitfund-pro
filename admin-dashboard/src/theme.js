import { createTheme } from "@mui/material/styles";
const theme = createTheme({
  palette: {
    primary: { main: "#3D5AFE" },
    secondary: { main: "#00C853" },
    error: { main: "#D32F2F" },
    warning: { main: "#FFD600" }
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { textTransform: "none" }
      }
    }
  }
});
export default theme;
