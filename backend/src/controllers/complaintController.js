import { dbAll, dbGet, dbRun } from '../config/db.js';
import * as aiService from '../services/aiService.js';
import { generatePDFReport } from '../services/pdfService.js';
import { generateCSVReport } from '../services/excelService.js';
import { createAndEmitNotification } from './notificationController.js';

/**
 * Propose/simulate notification to WhatsApp, SMS and Email
 */
function triggerExternalNotifications(user, complaint, type = "create") {
  const citizenName = user.name;
  const cId = `JS-${complaint.id || 'NEW'}`;
  console.log(`[EXTERNAL NOTIFICATION SYSTEM] --------------------------`);
  if (type === "create") {
    console.log(`💬 SMS Sent to ${user.phone || '9999999999'}: Dear ${citizenName}, your grievance ${cId} has been successfully registered and routed to the Delhi Department. Tracking Link: http://delhi.gov.in/track/${cId}`);
    console.log(`🟢 WhatsApp Alert to ${user.phone || '9999999999'}: JanSamadhan Status: Grievance ${cId} ("${complaint.title}") received. Status: Auto-Assigned. AI Priority: ${complaint.priority.toUpperCase()}`);
    console.log(`✉️ Email Sent to ${user.email}: Title: [JanSamadhan AI] Grievance Registered. Department: ${complaint.ai_category_predicted}. SLA Resolution Limit: ${complaint.sla_expiration}`);
  } else {
    console.log(`💬 SMS Sent to ${user.phone || '9999999999'}: Dear ${citizenName}, your grievance ${cId} status has been updated to [${complaint.status.toUpperCase()}]. Remarks: ${complaint.remarks}`);
    console.log(`🟢 WhatsApp Alert to ${user.phone || '9999999999'}: JanSamadhan Status: Grievance ${cId} is now marked ${complaint.status.toUpperCase()}. Action taken.`);
  }
  console.log(`--------------------------------------------------------`);
}

/**
 * File a new grievance with AI categorization, priority, sentiment, and duplicate detection
 */
export async function createComplaint(req, res) {
  const { title, description, district, location, latitude, longitude, evidenceUrl } = req.body;
  const citizenId = req.user.id;

  if (!title || !description || !district || !location) {
    return res.status(400).json({ success: false, message: 'Title, description, district, and location are required.' });
  }

  try {
    // 1. Run local AI prediction models
    const predictedCatCode = aiService.predictCategory(title, description);
    const predictedPriority = aiService.predictPriority(title, description);
    const sentiment = aiService.analyzeSentiment(description);
    const summary = aiService.summarizeComplaint(title, description);

    // 2. Fetch matched department details
    let dept = await dbGet('SELECT id, escalation_hours, name FROM departments WHERE code = ?', [predictedCatCode]);
    if (!dept) {
      // Fallback to Water Department
      dept = await dbGet("SELECT id, escalation_hours, name FROM departments LIMIT 1");
    }

    // 3. Scan for duplicates
    const dupCheck = await aiService.detectDuplicate(title, description, dept.id, district);

    // 4. Calculate SLA expiry time
    const slaHours = dept.escalation_hours || 24;
    const slaExpiration = new Date();
    slaExpiration.setHours(slaExpiration.getHours() + slaHours);

    // 5. Save Complaint record
    const insRes = await dbRun(
      `INSERT INTO complaints 
      (title, description, citizen_id, department_id, district, location, latitude, longitude, priority, status, evidence_url, ai_category_predicted, ai_priority_predicted, is_duplicate, duplicate_of_id, sentiment_score, ai_summary, sla_expiration)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        description,
        citizenId,
        dept.id,
        district,
        location,
        latitude || null,
        longitude || null,
        predictedPriority,
        'submitted',
        evidenceUrl || null,
        dept.name,
        predictedPriority.toUpperCase(),
        dupCheck.isDuplicate ? 1 : 0,
        dupCheck.duplicateOfId,
        sentiment,
        summary,
        slaExpiration.toISOString()
      ]
    );

    const newComplaintId = insRes.lastID;

    // 6. Record Complaint history entry
    await dbRun(
      'INSERT INTO complaint_history (complaint_id, action_by_user_id, previous_status, new_status, remarks) VALUES (?, ?, ?, ?, ?)',
      [newComplaintId, citizenId, null, 'submitted', 'Grievance lodged by citizen via JanSamadhan AI Portal.']
    );

    // 7. Route notifications to assign department officers
    const app = req.app;
    const deptOfficers = await dbAll('SELECT id, role FROM users WHERE role = ? AND department_id = ?', ['officer', dept.id]);
    for (const off of deptOfficers) {
      await createAndEmitNotification(app, {
        userId: off.id,
        complaintId: newComplaintId,
        title: `New Grievance Assigned`,
        message: `New complaint assigned: #JS-${newComplaintId} in ${dept.name}. Priority: ${predictedPriority.toUpperCase()}`,
        role: off.role,
        type: 'complaint',
        priority: predictedPriority
      });
    }

    const complaintObject = {
      id: newComplaintId,
      title,
      priority: predictedPriority,
      ai_category_predicted: dept.name,
      sla_expiration: slaExpiration.toLocaleString(),
      is_duplicate: dupCheck.isDuplicate,
      duplicate_of_id: dupCheck.duplicateOfId,
      sentiment_score: sentiment
    };

    // Get citizen details for notifications
    const citizen = await dbGet('SELECT name, email, phone FROM users WHERE id = ?', [citizenId]);
    triggerExternalNotifications(citizen, complaintObject, "create");

    return res.status(201).json({
      success: true,
      message: dupCheck.isDuplicate 
        ? 'Grievance submitted. Note: A potential duplicate was detected. System linked this to an active concern.'
        : 'Grievance submitted successfully.',
      complaint: complaintObject,
      aiPredictions: {
        category: dept.name,
        priority: predictedPriority,
        sentimentScore: sentiment,
        summary,
        duplicate: dupCheck
      }
    });
  } catch (error) {
    console.error('Error submitting complaint:', error);
    return res.status(500).json({ success: false, message: 'Database failure during complaint registration.' });
  }
}

/**
 * Fetch complaints list based on role-based filters
 */
export async function getComplaints(req, res) {
  const { role, id: userId, department_id: deptId } = req.user;
  const { status, priority, district, search } = req.query;

  let sql = `
    SELECT c.*, d.name as department_name, u.name as citizen_name
    FROM complaints c
    LEFT JOIN departments d ON c.department_id = d.id
    LEFT JOIN users u ON c.citizen_id = u.id
    WHERE 1=1
  `;
  const params = [];

  // Apply Role filtering
  if (role === 'citizen') {
    sql += ' AND c.citizen_id = ?';
    params.push(userId);
  } else if (role === 'officer') {
    sql += ' AND c.department_id = ?';
    params.push(deptId);
  }

  // Filter params
  if (status) {
    sql += ' AND c.status = ?';
    params.push(status);
  }
  if (priority) {
    sql += ' AND c.priority = ?';
    params.push(priority);
  }
  if (district) {
    sql += ' AND c.district = ?';
    params.push(district);
  }
  if (search) {
    sql += ' AND (c.title LIKE ? OR c.description LIKE ? OR c.id LIKE ?)';
    const searchParam = `%${search}%`;
    params.push(searchParam, searchParam, `%${search.replace('JS-', '')}%`);
  }

  sql += ' ORDER BY c.created_at DESC';

  try {
    const complaints = await dbAll(sql, params);
    return res.json({ success: true, count: complaints.length, complaints });
  } catch (error) {
    console.error('Fetch complaints error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving complaints list.' });
  }
}

/**
 * Fetch single complaint details and its full activity timeline
 */
export async function getComplaintById(req, res) {
  const { id } = req.params;
  const { role, id: userId, department_id: deptId } = req.user;

  try {
    const complaint = await dbGet(
      `SELECT c.*, d.name as department_name, u.name as citizen_name, u.phone as citizen_phone, u.email as citizen_email
       FROM complaints c
       LEFT JOIN departments d ON c.department_id = d.id
       LEFT JOIN users u ON c.citizen_id = u.id
       WHERE c.id = ?`,
      [id]
    );

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Grievance record not found.' });
    }

    // Verify Access rights
    if (role === 'citizen' && complaint.citizen_id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden. Access to this grievance is restricted.' });
    }
    if (role === 'officer' && complaint.department_id !== deptId) {
      return res.status(403).json({ success: false, message: 'Forbidden. Department lock match failure.' });
    }

    const history = await dbAll(
      `SELECT h.*, u.name as action_by_name, u.role as action_by_role
       FROM complaint_history h
       LEFT JOIN users u ON h.action_by_user_id = u.id
       WHERE h.complaint_id = ?
       ORDER BY h.created_at ASC`,
      [id]
    );

    return res.json({ success: true, complaint, history });
  } catch (error) {
    console.error('Fetch complaint details error:', error);
    return res.status(500).json({ success: false, message: 'Server database read error.' });
  }
}

/**
 * Check for duplicates live (while typing)
 */
export async function checkDuplicateGrievance(req, res) {
  const { title, description, district } = req.body;
  if (!title || !description || !district) {
    return res.status(400).json({ success: false, message: 'Title, description and district required.' });
  }

  try {
    // Categorize first to limit check to the targeted department
    const predictedCatCode = aiService.predictCategory(title, description);
    const dept = await dbGet('SELECT id FROM departments WHERE code = ?', [predictedCatCode]);
    if (!dept) {
      return res.json({ success: true, isDuplicate: false, message: 'No similar grievance found.' });
    }

    const dup = await aiService.detectDuplicate(title, description, dept.id, district);
    if (dup.isDuplicate) {
      const match = await dbGet('SELECT title, status FROM complaints WHERE id = ?', [dup.duplicateOfId]);
      return res.json({
        success: true,
        isDuplicate: true,
        duplicateOfId: dup.duplicateOfId,
        matchTitle: match ? match.title : '',
        matchStatus: match ? match.status : '',
        similarity: dup.similarity,
        message: `Warning: A similar grievance exists in ${district} with ID JS-${dup.duplicateOfId}.`
      });
    }

    return res.json({ success: true, isDuplicate: false });
  } catch (error) {
    console.error('Fuzzy check error:', error);
    return res.status(500).json({ success: false, message: 'Fuzzy similarity scanning failure.' });
  }
}

/**
 * Transition complaint state (Officer/CM updates workflow)
 */
export async function updateComplaintStatus(req, res) {
  const { id } = req.params;
  const { status, remarks, evidenceUrl } = req.body;
  const userId = req.user.id;

  if (!status) {
    return res.status(400).json({ success: false, message: 'Target status is required.' });
  }

  try {
    const complaint = await dbGet('SELECT citizen_id, status, title, department_id FROM complaints WHERE id = ?', [id]);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Grievance record not found.' });
    }

    const prevStatus = complaint.status;

    // Update DB
    await dbRun(
      'UPDATE complaints SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, id]
    );

    // Save history
    await dbRun(
      'INSERT INTO complaint_history (complaint_id, action_by_user_id, previous_status, new_status, remarks, evidence_url) VALUES (?, ?, ?, ?, ?, ?)',
      [id, userId, prevStatus, status, remarks || `Grievance status updated to ${status}.`, evidenceUrl || null]
    );

    const app = req.app;

    // Notify Citizen (Trigger 2 and 3)
    const citizen = await dbGet('SELECT name, email, phone FROM users WHERE id = ?', [complaint.citizen_id]);
    if (citizen) {
      const isResolved = status === 'resolved';
      const notifTitle = isResolved ? `Grievance Resolved: JS-${id}` : `Grievance Status Updated: JS-${id}`;
      const notifMsg = isResolved 
        ? `Your complaint JS-${id} has been resolved successfully. Please click to review and submit your feedback.` 
        : `Status update: Your complaint #JS-${id} ("${complaint.title}") is now ${status.toUpperCase().replace('_', ' ')}.`;

      await createAndEmitNotification(app, {
        userId: complaint.citizen_id,
        complaintId: id,
        title: notifTitle,
        message: notifMsg,
        role: 'citizen',
        type: isResolved ? 'resolved' : 'complaint',
        priority: 'medium'
      });

      triggerExternalNotifications(citizen, { id, title: complaint.title, status, remarks: remarks || '' }, "update");
    }

    // Trigger Escalation (Trigger 5)
    if (status === 'escalated') {
      const cms = await dbAll("SELECT id, role FROM users WHERE role = 'cm'");
      const admins = await dbAll("SELECT id, role FROM users WHERE role = 'admin'");
      const officers = await dbAll("SELECT id, role FROM users WHERE role = 'officer' AND department_id = ?", [complaint.department_id]);

      const msg = `Complaint JS-${id} ("${complaint.title}") has been escalated to CM Office.`;
      const escTitle = `Complaint Escalated: JS-${id}`;

      const recipients = [...cms, ...admins, ...officers];
      const seenIds = new Set();
      for (const r of recipients) {
        if (!seenIds.has(r.id)) {
          seenIds.add(r.id);
          await createAndEmitNotification(app, {
            userId: r.id,
            complaintId: id,
            title: escTitle,
            message: msg,
            role: r.role,
            type: 'escalation',
            priority: 'high'
          });
        }
      }
    }

    return res.json({ success: true, message: `Grievance successfully updated to ${status}.` });
  } catch (error) {
    console.error('Update status error:', error);
    return res.status(500).json({ success: false, message: 'Server database error during update.' });
  }
}

/**
 * Add citizen rating and review feedback
 */
export async function addFeedback(req, res) {
  const { id } = req.params;
  const { rating, feedbackRemarks } = req.body;
  const citizenId = req.user.id;

  if (!rating) {
    return res.status(400).json({ success: false, message: 'Rating is required.' });
  }

  try {
    const complaint = await dbGet('SELECT citizen_id, status FROM complaints WHERE id = ?', [id]);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Grievance not found.' });
    }

    if (complaint.citizen_id !== citizenId) {
      return res.status(403).json({ success: false, message: 'Unauthorized. You cannot submit feedback on this complaint.' });
    }

    if (complaint.status !== 'resolved') {
      return res.status(400).json({ success: false, message: 'Feedback is only accepted for resolved grievances.' });
    }

    await dbRun(
      'UPDATE complaints SET rating = ?, feedback_remarks = ? WHERE id = ?',
      [rating, feedbackRemarks || null, id]
    );

    return res.json({ success: true, message: 'Feedback submitted. Thank you for your review.' });
  } catch (error) {
    console.error('Feedback error:', error);
    return res.status(500).json({ success: false, message: 'Database failure during feedback submission.' });
  }
}

/**
 * Export grievances to PDF/CSV Reports
 */
export async function exportReport(req, res) {
  const { format } = req.query;
  const { role, department_id: deptId } = req.user;

  try {
    // Fetch relevant list based on roles
    let sql = `
      SELECT c.*, d.name as department_name, u.name as citizen_name
      FROM complaints c
      LEFT JOIN departments d ON c.department_id = d.id
      LEFT JOIN users u ON c.citizen_id = u.id
      WHERE 1=1
    `;
    const params = [];
    
    if (role === 'officer') {
      sql += ' AND c.department_id = ?';
      params.push(deptId);
    }
    
    sql += ' ORDER BY c.created_at DESC';
    const complaints = await dbAll(sql, params);

    if (format === 'csv') {
      const csv = generateCSVReport(complaints);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=JanSamadhan_Executive_Report.csv');
      return res.send(csv);
    } else {
      const html = generatePDFReport(complaints);
      res.setHeader('Content-Type', 'text/html');
      return res.send(html);
    }
  } catch (error) {
    console.error('Report export failure:', error);
    return res.status(500).json({ success: false, message: 'Failed to compile report exports.' });
  }
}
