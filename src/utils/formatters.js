export const formatDate = (value) => value ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Not available';
export const formatShortDate = (value) => value ? new Date(value).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'Not available';
export const initials = (name = 'User') => name.trim().split(/\\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
export const statusClass = (status = '') => `status status-${status.toLowerCase()}`;
export const severityClass = (severity = '') => `severity severity-${severity.toLowerCase()}`;
