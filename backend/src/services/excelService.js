/**
 * Excel Service - Generates structured CSV outputs
 * that can be natively opened in Microsoft Excel or Google Sheets.
 */

export function generateCSVReport(complaints) {
  const headers = [
    "Complaint ID",
    "Grievance Title",
    "Description",
    "Citizen Name",
    "Department",
    "District",
    "Exact Location",
    "Latitude",
    "Longitude",
    "Priority Level",
    "Current Status",
    "AI Category Predicted",
    "AI Priority Predicted",
    "Is Duplicate",
    "Sentiment Score",
    "SLA Expiry Date",
    "Created At"
  ];

  const rows = complaints.map(c => [
    `JS-${c.id}`,
    c.title,
    c.description,
    c.citizen_name || `User #${c.citizen_id}`,
    c.department_name || 'Unassigned',
    c.district,
    c.location,
    c.latitude || '',
    c.longitude || '',
    c.priority,
    c.status,
    c.ai_category_predicted || '',
    c.ai_priority_predicted || '',
    c.is_duplicate ? 'Yes' : 'No',
    c.sentiment_score,
    c.sla_expiration || '',
    c.created_at
  ]);

  // Escape quotes and format cells
  const formatCell = (val) => {
    if (val === null || val === undefined) return '""';
    let str = String(val);
    // Escape double quotes
    str = str.replace(/"/g, '""');
    // Wrap in double quotes if there are commas, quotes, or newlines
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return `"${str}"`;
    }
    return `"${str}"`;
  };

  const csvContent = [
    headers.map(formatCell).join(','),
    ...rows.map(row => row.map(formatCell).join(','))
  ].join('\r\n');

  return csvContent;
}
