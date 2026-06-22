import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { dbGet, dbRun, dbAll } from '../config/db.js';
import { createAndEmitNotification } from './notificationController.js';

const JWT_SECRET = process.env.JWT_SECRET || 'delhi_jansamadhan_secret_key_2026';

/**
 * Register a new Citizen user
 */
export async function register(req, res) {
  const { 
    name, email, phone, password, 
    house_no, street, landmark, district, state, pincode, latitude, longitude,
    profile_photo
  } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
  }

  try {
    // Check if user already exists
    const existingUser = await dbGet('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User with this email already exists.' });
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    const result = await dbRun(
      `INSERT INTO users (
        name, email, phone, password_hash, role, 
        house_no, street, landmark, district, state, pincode, latitude, longitude,
        profile_photo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name, email, phone || null, passwordHash, 'citizen', 
        house_no || null, street || null, landmark || null, district || null, state || null, pincode || null, latitude || null, longitude || null,
        profile_photo || null
      ]
    );

    const token = jwt.sign(
      { 
        id: result.lastID, name, email, role: 'citizen', department_id: null,
        house_no, street, landmark, district, state, pincode, latitude, longitude,
        profile_photo
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Trigger 6: notify admin of new citizen registration
    try {
      const app = req.app;
      const admins = await dbAll("SELECT id, role FROM users WHERE role = 'admin'");
      for (const admin of admins) {
        await createAndEmitNotification(app, {
          userId: admin.id,
          title: "New Citizen Registration",
          message: `New citizen registered: ${name} (${email})`,
          role: admin.role,
          type: 'system',
          priority: 'low'
        });
      }
    } catch (e) {
      console.error('Error triggering registration audit notification:', e);
    }

    return res.status(201).json({
      success: true,
      message: 'Citizen registered successfully.',
      token,
      user: { 
        id: result.lastID, name, email, role: 'citizen',
        phone, house_no, street, landmark, district, state, pincode, latitude, longitude,
        profile_photo
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ success: false, message: 'Server database error during registration.' });
  }
}

/**
 * Authenticate login for Citizens, Officers, and CM
 */
export async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  }

  try {
    const user = await dbGet(
      'SELECT id, name, email, phone, password_hash, role, department_id, status, house_no, street, landmark, district, state, pincode, latitude, longitude, profile_photo FROM users WHERE email = ?',
      [email]
    );

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. User not found.' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'User account has been deactivated.' });
    }

    const isPasswordValid = bcrypt.compareSync(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. Incorrect password.' });
    }

    // Include department info if user is an officer
    let departmentName = null;
    if (user.department_id) {
      const dept = await dbGet('SELECT name FROM departments WHERE id = ?', [user.department_id]);
      if (dept) departmentName = dept.name;
    }

    const token = jwt.sign(
      { 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        role: user.role, 
        department_id: user.department_id,
        department_name: departmentName,
        house_no: user.house_no,
        street: user.street,
        landmark: user.landmark,
        district: user.district,
        state: user.state,
        pincode: user.pincode,
        latitude: user.latitude,
        longitude: user.longitude,
        profile_photo: user.profile_photo
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        department_id: user.department_id,
        department_name: departmentName,
        house_no: user.house_no,
        street: user.street,
        landmark: user.landmark,
        district: user.district,
        state: user.state,
        pincode: user.pincode,
        latitude: user.latitude,
        longitude: user.longitude,
        profile_photo: user.profile_photo
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Server error during login.' });
  }
}

/**
 * Get profile details of active session
 */
export async function getProfile(req, res) {
  try {
    const user = await dbGet(
      'SELECT id, name, email, phone, role, department_id, house_no, street, landmark, district, state, pincode, latitude, longitude, profile_photo, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User profile not found.' });
    }

    return res.json({ success: true, user });
  } catch (error) {
    console.error('Fetch profile error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving profile.' });
  }
}

/**
 * Update Citizen Profile Details
 */
export async function updateProfile(req, res) {
  const userId = req.user.id;
  const {
    email, phone, house_no, street, landmark, district, state, pincode, latitude, longitude, password, profile_photo
  } = req.body;

  try {
    // Verify user exists and check email uniqueness if changing email
    if (email) {
      const existingUser = await dbGet('SELECT id FROM users WHERE email = ? AND id != ?', [email, userId]);
      if (existingUser) {
        return res.status(400).json({ success: false, message: 'User with this email already exists.' });
      }
    }

    let updateFields = [];
    let params = [];

    if (email) { updateFields.push('email = ?'); params.push(email); }
    if (phone !== undefined) { updateFields.push('phone = ?'); params.push(phone); }
    if (house_no !== undefined) { updateFields.push('house_no = ?'); params.push(house_no); }
    if (street !== undefined) { updateFields.push('street = ?'); params.push(street); }
    if (landmark !== undefined) { updateFields.push('landmark = ?'); params.push(landmark); }
    if (district !== undefined) { updateFields.push('district = ?'); params.push(district); }
    if (state !== undefined) { updateFields.push('state = ?'); params.push(state); }
    if (pincode !== undefined) { updateFields.push('pincode = ?'); params.push(pincode); }
    if (latitude !== undefined) { updateFields.push('latitude = ?'); params.push(latitude); }
    if (longitude !== undefined) { updateFields.push('longitude = ?'); params.push(longitude); }
    if (profile_photo !== undefined) { updateFields.push('profile_photo = ?'); params.push(profile_photo); }

    if (password) {
      const salt = bcrypt.genSaltSync(10);
      const passwordHash = bcrypt.hashSync(password, salt);
      updateFields.push('password_hash = ?');
      params.push(passwordHash);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ success: false, message: 'No profile updates received.' });
    }

    params.push(userId);
    await dbRun(
      `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`,
      params
    );

    const updatedUser = await dbGet(
      'SELECT id, name, email, phone, role, department_id, house_no, street, landmark, district, state, pincode, latitude, longitude, profile_photo FROM users WHERE id = ?',
      [userId]
    );

    const token = jwt.sign(
      { 
        id: updatedUser.id, 
        name: updatedUser.name, 
        email: updatedUser.email, 
        role: updatedUser.role, 
        department_id: updatedUser.department_id,
        house_no: updatedUser.house_no,
        street: updatedUser.street,
        landmark: updatedUser.landmark,
        district: updatedUser.district,
        state: updatedUser.state,
        pincode: updatedUser.pincode,
        latitude: updatedUser.latitude,
        longitude: updatedUser.longitude,
        profile_photo: updatedUser.profile_photo
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Trigger 7: generate audit notification for admin
    try {
      const app = req.app;
      const admins = await dbAll("SELECT id, role FROM users WHERE role = 'admin'");
      for (const admin of admins) {
        await createAndEmitNotification(app, {
          userId: admin.id,
          title: "User Profile Updated",
          message: `User profile details updated: ${updatedUser.name} (${updatedUser.email})`,
          role: admin.role,
          type: 'system',
          priority: 'low'
        });
      }
    } catch (e) {
      console.error('Error triggering profile update notification:', e);
    }

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      token,
      user: updatedUser
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ success: false, message: 'Server database error during profile update.' });
  }
}
