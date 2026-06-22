import { dbAll, dbGet, dbRun } from '../config/db.js';

/**
 * Fetch all notifications (for Admin, fetches all; for others, fetches their specific inbox)
 */
export async function getNotifications(req, res) {
  const userId = req.user.id;
  const role = req.user.role;

  try {
    let sql = 'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC';
    let params = [userId];

    if (role === 'admin') {
      sql = 'SELECT * FROM notifications ORDER BY created_at DESC';
      params = [];
    }

    const rows = await dbAll(sql, params);
    
    // Map SQLite database keys to MongoDB JSON Schema requested by the user
    const notifications = rows.map(r => ({
      _id: r.id,
      userId: r.user_id,
      complaintId: r.complaint_id,
      title: r.title,
      message: r.message,
      role: r.role,
      type: r.type,
      priority: r.priority,
      readStatus: r.read_status === 1,
      createdAt: r.created_at
    }));

    return res.json({ success: true, count: notifications.length, notifications });
  } catch (error) {
    console.error('Fetch notifications error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving notifications.' });
  }
}

/**
 * Create a notification manually and push it in real-time
 */
export async function createNotification(req, res) {
  const { userId, complaintId, title, message, role, type, priority } = req.body;

  if (!userId || !title || !message) {
    return res.status(400).json({ success: false, message: 'Recipient userId, title, and message are required.' });
  }

  try {
    const userRole = role || 'citizen';
    const msgType = type || 'info';
    const msgPrio = priority || 'low';

    const insRes = await dbRun(
      `INSERT INTO notifications (user_id, complaint_id, title, message, role, type, priority, read_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [userId, complaintId || null, title, message, userRole, msgType, msgPrio]
    );

    const newNotification = {
      _id: insRes.lastID,
      userId,
      complaintId: complaintId || null,
      title,
      message,
      role: userRole,
      type: msgType,
      priority: msgPrio,
      readStatus: false,
      createdAt: new Date().toISOString()
    };

    // Emit real-time notification via WebSocket
    const sendNotification = req.app.get('sendNotification');
    if (sendNotification) {
      sendNotification(userId, newNotification);
    }

    return res.status(201).json({ success: true, notification: newNotification });
  } catch (error) {
    console.error('Create notification error:', error);
    return res.status(500).json({ success: false, message: 'Database error creating notification.' });
  }
}

/**
 * Mark a specific notification as read
 */
export async function markAsRead(req, res) {
  const { id } = req.params;
  const userId = req.user.id;
  const role = req.user.role;

  try {
    // Verify notification ownership (unless admin)
    const notification = await dbGet('SELECT user_id FROM notifications WHERE id = ?', [id]);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    if (role !== 'admin' && notification.user_id !== userId) {
      return res.status(403).json({ success: false, message: 'Unauthorized action.' });
    }

    await dbRun('UPDATE notifications SET read_status = 1 WHERE id = ?', [id]);

    return res.json({ success: true, message: 'Notification marked as read.' });
  } catch (error) {
    console.error('Mark notification read error:', error);
    return res.status(500).json({ success: false, message: 'Database update failed.' });
  }
}

/**
 * Mark all notifications for the active user as read
 */
export async function markAllAsRead(req, res) {
  const userId = req.user.id;

  try {
    await dbRun('UPDATE notifications SET read_status = 1 WHERE user_id = ?', [userId]);

    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    return res.status(500).json({ success: false, message: 'Database update failed.' });
  }
}

/**
 * Delete a specific notification
 */
export async function deleteNotification(req, res) {
  const { id } = req.params;
  const userId = req.user.id;
  const role = req.user.role;

  try {
    // Verify notification ownership (unless admin)
    const notification = await dbGet('SELECT user_id FROM notifications WHERE id = ?', [id]);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    if (role !== 'admin' && notification.user_id !== userId) {
      return res.status(403).json({ success: false, message: 'Unauthorized action.' });
    }

    await dbRun('DELETE FROM notifications WHERE id = ?', [id]);

    return res.json({ success: true, message: 'Notification deleted.' });
  } catch (error) {
    console.error('Delete notification error:', error);
    return res.status(500).json({ success: false, message: 'Database delete failed.' });
  }
}

/**
 * Clear all notifications for the active user
 */
export async function clearAll(req, res) {
  const userId = req.user.id;

  try {
    await dbRun('DELETE FROM notifications WHERE user_id = ?', [userId]);

    return res.json({ success: true, message: 'All notifications cleared.' });
  } catch (error) {
    console.error('Clear all notifications error:', error);
    return res.status(500).json({ success: false, message: 'Database clear operation failed.' });
  }
}

/**
 * Helper to create and broadcast a notification in one step
 */
export async function createAndEmitNotification(app, { userId, complaintId, title, message, role, type, priority }) {
  try {
    const res = await dbRun(
      `INSERT INTO notifications (user_id, complaint_id, title, message, role, type, priority, read_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [userId, complaintId || null, title, message, role, type || 'info', priority || 'low']
    );

    const sendNotification = app?.get('sendNotification');
    if (sendNotification) {
      sendNotification(userId, {
        _id: res.lastID,
        userId,
        complaintId: complaintId || null,
        title,
        message,
        role,
        type: type || 'info',
        priority: priority || 'low',
        readStatus: false,
        createdAt: new Date().toISOString()
      });
    }
  } catch (error) {
    console.error('Error creating helper notification:', error);
  }
}
