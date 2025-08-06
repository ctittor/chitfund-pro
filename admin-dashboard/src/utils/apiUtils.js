export function formatDate(dateString) {
  try {
    return new Date(dateString).toLocaleDateString();
  } catch {
    return "";
  }
}

export function formatDateTime(dateString) {
  try {
    return new Date(dateString).toLocaleString();
  } catch {
    return "";
  }
}
