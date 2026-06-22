/**
 * PDF Service - Generates styled, print-friendly HTML reports
 * designed to be printed to PDF directly by the browser.
 */

export function generatePDFReport(complaints, title = "JanSamadhan AI - Grievance Executive Report") {
  const dateStr = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  
  const rows = complaints.map((c, i) => `
    <tr class="${i % 2 === 0 ? 'bg-gray-50' : 'bg-white'} border-b">
      <td class="px-4 py-2 text-xs font-semibold">#JS-${c.id}</td>
      <td class="px-4 py-2 text-xs font-bold text-gray-800">${escapeHTML(c.title)}</td>
      <td class="px-4 py-2 text-xs text-gray-600">${escapeHTML(c.department_name || 'Unassigned')}</td>
      <td class="px-4 py-2 text-xs text-gray-600">${escapeHTML(c.district)}</td>
      <td class="px-4 py-2 text-xs font-bold text-center">
        <span class="px-2 py-0.5 rounded text-[10px] uppercase ${getPriorityStyle(c.priority)}">
          ${c.priority}
        </span>
      </td>
      <td class="px-4 py-2 text-xs font-bold text-center">
        <span class="px-2 py-0.5 rounded text-[10px] uppercase ${getStatusStyle(c.status)}">
          ${c.status.replace('_', ' ')}
        </span>
      </td>
      <td class="px-4 py-2 text-xs text-gray-500">${new Date(c.created_at).toLocaleDateString('en-IN')}</td>
    </tr>
  `).join('');

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${title}</title>
      <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet">
      <style>
        @media print {
          .no-print { display: none; }
          body { font-size: 12px; line-height: 1.5; color: #000; background: #fff; }
          .page-break { page-break-before: always; }
        }
      </style>
    </head>
    <body class="bg-gray-100 p-8 font-sans">
      <div class="max-w-4xl mx-auto bg-white p-8 rounded shadow border border-gray-200">
        
        <!-- Header -->
        <div class="flex justify-between items-center border-b-2 border-indigo-900 pb-6 mb-6">
          <div class="flex items-center space-x-4">
            <div class="w-16 h-16 bg-gradient-to-tr from-indigo-900 to-orange-500 rounded-full flex items-center justify-center text-white font-bold text-xl">
              DL
            </div>
            <div>
              <h1 class="text-xl font-bold text-indigo-900 uppercase">Delhi Chief Minister's Office</h1>
              <p class="text-xs text-gray-600 font-semibold uppercase tracking-wider">JanSamadhan AI - Smart Grievance Platform</p>
            </div>
          </div>
          <div class="text-right">
            <button onclick="window.print()" class="no-print bg-indigo-900 hover:bg-indigo-800 text-white px-4 py-2 rounded font-semibold text-xs shadow transition">
              Print / Save PDF
            </button>
            <p class="text-xs text-gray-500 mt-2">Report Date: ${dateStr}</p>
          </div>
        </div>

        <!-- Meta Summary Grid -->
        <div class="grid grid-cols-4 gap-4 mb-6">
          <div class="bg-indigo-50 p-3 rounded border border-indigo-100 text-center">
            <p class="text-xs text-indigo-600 font-semibold uppercase">Total Complaints</p>
            <p class="text-2xl font-bold text-indigo-900">${complaints.length}</p>
          </div>
          <div class="bg-green-50 p-3 rounded border border-green-100 text-center">
            <p class="text-xs text-green-600 font-semibold uppercase">Resolved</p>
            <p class="text-2xl font-bold text-green-900">${complaints.filter(c => c.status === 'resolved').length}</p>
          </div>
          <div class="bg-yellow-50 p-3 rounded border border-yellow-100 text-center">
            <p class="text-xs text-yellow-600 font-semibold uppercase">Pending/In Progress</p>
            <p class="text-2xl font-bold text-yellow-900">${complaints.filter(c => ['submitted', 'assigned', 'in_progress'].includes(c.status)).length}</p>
          </div>
          <div class="bg-red-50 p-3 rounded border border-red-100 text-center">
            <p class="text-xs text-red-600 font-semibold uppercase">Escalated (SLA Breached)</p>
            <p class="text-2xl font-bold text-red-900">${complaints.filter(c => c.status === 'escalated').length}</p>
          </div>
        </div>

        <!-- Table -->
        <div class="overflow-x-auto">
          <table class="min-w-full table-auto">
            <thead>
              <tr class="bg-indigo-900 text-white text-left text-xs uppercase">
                <th class="px-4 py-2.5">ID</th>
                <th class="px-4 py-2.5">Grievance Title</th>
                <th class="px-4 py-2.5">Department</th>
                <th class="px-4 py-2.5">District</th>
                <th class="px-4 py-2.5 text-center">Priority</th>
                <th class="px-4 py-2.5 text-center">Status</th>
                <th class="px-4 py-2.5">Submitted On</th>
              </tr>
            </thead>
            <tbody>
              ${rows.length > 0 ? rows : `<tr><td colspan="7" class="text-center py-6 text-gray-500">No grievances recorded.</td></tr>`}
            </tbody>
          </table>
        </div>

        <!-- Footer -->
        <div class="mt-8 pt-4 border-t text-center text-[10px] text-gray-500">
          This is an AI-generated official dashboard report compiled for the Delhi Chief Minister's Office Grievance Cell.
        </div>
      </div>
    </body>
    </html>
  `;
}

function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getPriorityStyle(priority) {
  switch (priority) {
    case 'critical': return 'bg-red-200 text-red-800';
    case 'high': return 'bg-orange-200 text-orange-800';
    case 'medium': return 'bg-yellow-200 text-yellow-800';
    default: return 'bg-blue-200 text-blue-800';
  }
}

function getStatusStyle(status) {
  switch (status) {
    case 'resolved': return 'bg-green-200 text-green-800';
    case 'in_progress': return 'bg-blue-200 text-blue-800';
    case 'assigned': return 'bg-indigo-200 text-indigo-800';
    case 'escalated': return 'bg-red-200 text-red-800';
    default: return 'bg-gray-200 text-gray-800';
  }
}
