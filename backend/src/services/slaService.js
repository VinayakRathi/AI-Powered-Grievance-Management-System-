import { dbAll, dbGet, dbRun } from '../config/db.js';

export function startSlaChecker(app) {
  console.log('⏰ SLA Breach Monitoring Service Started (60s check interval).');
  
  // Run check immediately on start, then every 60 seconds
  checkSlaBreaches(app);
  setInterval(() => {
    checkSlaBreaches(app);
  }, 60000);
}

async function checkSlaBreaches(app) {
  try {
    // Fetch all unresolved, active complaints
    const activeComplaints = await dbAll(`
      SELECT c.id, c.title, c.priority, c.department_id, c.sla_expiration, d.name as department_name 
      FROM complaints c
      LEFT JOIN departments d ON c.department_id = d.id
      WHERE c.status IN ('submitted', 'assigned', 'in_progress')
    `);

    const now = new Date();
    const breached = activeComplaints.filter(c => c.sla_expiration && new Date(c.sla_expiration) < now);

    for (const c of breached) {
      // Check if an SLA notification already exists for this complaint
      const existingNotification = await dbGet(
        "SELECT id FROM notifications WHERE type = 'sla' AND complaint_id = ?",
        [c.id]
      );

      if (!existingNotification) {
        console.log(`🚨 SLA Breach detected for Complaint #JS-${c.id}`);

        // Fetch recipients:
        // 1. Department Officer(s) assigned to this department
        const officers = await dbAll("SELECT id, role FROM users WHERE role = 'officer' AND department_id = ?", [c.department_id]);
        
        // 2. CM Office users
        const cms = await dbAll("SELECT id, role FROM users WHERE role = 'cm'");
        
        // 3. Admin users
        const admins = await dbAll("SELECT id, role FROM users WHERE role = 'admin'");

        const message = `Complaint #JS-${c.id} ("${c.title}") in ${c.department_name || 'Department'} breached SLA and requires urgent action.`;
        const title = `SLA Breach Alert: JS-${c.id}`;

        const recipients = [...officers, ...cms, ...admins];
        const uniqueRecipients = [];
        const seenIds = new Set();

        for (const r of recipients) {
          if (!seenIds.has(r.id)) {
            seenIds.add(r.id);
            uniqueRecipients.push(r);
          }
        }

        const sendNotification = app?.get('sendNotification');

        // Insert database entries & emit real-time messages
        for (const recipient of uniqueRecipients) {
          const res = await dbRun(
            `INSERT INTO notifications (user_id, complaint_id, title, message, role, type, priority, read_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
            [recipient.id, c.id, title, message, recipient.role, 'sla', 'critical']
          );

          if (sendNotification) {
            sendNotification(recipient.id, {
              _id: res.lastID,
              userId: recipient.id,
              complaintId: c.id,
              title,
              message,
              role: recipient.role,
              type: 'sla',
              priority: 'critical',
              readStatus: false,
              createdAt: new Date().toISOString()
            });
          }
        }
      }
    }
  } catch (error) {
    console.error('Error running SLA breach check:', error);
  }
}
