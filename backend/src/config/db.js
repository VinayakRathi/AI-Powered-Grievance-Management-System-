import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const dbPath = path.resolve(process.env.SQLITE_DB_PATH || './jansamadhan.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection failed:', err.message);
  } else {
    console.log('Connected to SQLite Database at:', dbPath);
  }
});

// Wrap db run/all/get/exec in Promises for async/await usage
export const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
};

export const dbAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

export const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

export const dbExec = (sql) => {
  return new Promise((resolve, reject) => {
    db.exec(sql, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
};

export async function initDatabase() {
  console.log('Initializing Database Tables...');

  // 1. Create Departments Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      description TEXT,
      escalation_hours INTEGER DEFAULT 24,
      icon TEXT
    )
  `);

  // 2. Create Users Table (includes new Address and Geolocation columns for citizen registration)
  await dbRun(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('citizen', 'officer', 'admin', 'cm')),
      department_id INTEGER,
      status TEXT DEFAULT 'active',
      house_no TEXT,
      street TEXT,
      landmark TEXT,
      district TEXT,
      state TEXT,
      pincode TEXT,
      latitude REAL,
      longitude REAL,
      profile_photo TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(department_id) REFERENCES departments(id)
    )
  `);

  // Dynamically add columns to support existing databases
  const addColumn = async (colName, colType) => {
    try {
      await dbRun(`ALTER TABLE users ADD COLUMN ${colName} ${colType}`);
      console.log(`Database Schema Update: Added ${colName} column.`);
    } catch (e) {
      // Ignored if column already exists
    }
  };
  await addColumn('house_no', 'TEXT');
  await addColumn('street', 'TEXT');
  await addColumn('landmark', 'TEXT');
  await addColumn('district', 'TEXT');
  await addColumn('state', 'TEXT');
  await addColumn('pincode', 'TEXT');
  await addColumn('latitude', 'REAL');
  await addColumn('longitude', 'REAL');
  await addColumn('profile_photo', 'TEXT');


  // 3. Create Complaints Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS complaints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      citizen_id INTEGER NOT NULL,
      department_id INTEGER NOT NULL,
      district TEXT NOT NULL,
      location TEXT NOT NULL,
      latitude REAL,
      longitude REAL,
      priority TEXT DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high', 'critical')),
      status TEXT DEFAULT 'submitted' CHECK(status IN ('submitted', 'assigned', 'in_progress', 'resolved', 'escalated')),
      evidence_url TEXT,
      ai_category_predicted TEXT,
      ai_priority_predicted TEXT,
      is_duplicate INTEGER DEFAULT 0,
      duplicate_of_id INTEGER,
      sentiment_score REAL DEFAULT 0.0,
      ai_summary TEXT,
      rating INTEGER,
      feedback_remarks TEXT,
      sla_expiration DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(citizen_id) REFERENCES users(id),
      FOREIGN KEY(department_id) REFERENCES departments(id),
      FOREIGN KEY(duplicate_of_id) REFERENCES complaints(id)
    )
  `);

  // 4. Create ComplaintHistory Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS complaint_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_id INTEGER NOT NULL,
      action_by_user_id INTEGER NOT NULL,
      previous_status TEXT,
      new_status TEXT NOT NULL,
      remarks TEXT,
      evidence_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(complaint_id) REFERENCES complaints(id),
      FOREIGN KEY(action_by_user_id) REFERENCES users(id)
    )
  `);

  // 5. Create Notifications Table
  try {
    const columns = await dbAll("PRAGMA table_info(notifications)");
    const hasTitle = columns.some(c => c.name === 'title');
    if (columns.length > 0 && !hasTitle) {
      await dbRun("DROP TABLE IF EXISTS notifications");
      console.log("Database Schema Update: Dropped old notifications table.");
    }
  } catch (e) {
    // Table might not exist yet
  }

  await dbRun(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      complaint_id INTEGER,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      role TEXT,
      type TEXT DEFAULT 'info',
      priority TEXT DEFAULT 'low',
      read_status INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(complaint_id) REFERENCES complaints(id)
    )
  `);

  // 6. Create NewsUpdates Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS news_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      type TEXT DEFAULT 'announcement',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // --- Seeding Initial Data if empty ---
  const deptCount = await dbGet('SELECT COUNT(*) as count FROM departments');
  if (deptCount.count === 0) {
    console.log('Seeding departments...');
    const depts = [
      { name: 'Roads & Infrastructure', code: 'ROADS', desc: 'Potholes, broken roads, pavement repairs', hours: 48, icon: 'Road' },
      { name: 'Delhi Jal Board (Water)', code: 'WATER', desc: 'Water leakage, supply shortage, contamination', hours: 24, icon: 'Droplet' },
      { name: 'Power & Electricity (BSES/NDPL)', code: 'ELECTRICITY', desc: 'Load shedding, transformer sparking, billing errors', hours: 12, icon: 'Zap' },
      { name: 'Municipal Sanitation & Waste', code: 'SANITATION', desc: 'Garbage accumulation, clogged drains, street sweeping', hours: 24, icon: 'Trash2' },
      { name: 'Public Transport (DTC/Metro)', code: 'TRANSPORT', desc: 'Bus delays, metro station maintenance, e-rickshaw issues', hours: 36, icon: 'Bus' },
      { name: 'Health & Mohalla Clinics', code: 'HEALTH', desc: 'Medicine shortage, clinic hygiene, doctor unavailability', hours: 24, icon: 'HeartPulse' },
      { name: 'Delhi Police & Safety', code: 'POLICE', desc: 'Street lights, dark spots, patrolling requests, local nuisance', hours: 12, icon: 'Shield' },
      { name: 'Education & Gov Schools', code: 'EDUCATION', desc: 'School infrastructure, mid-day meal issues, staff absence', hours: 48, icon: 'GraduationCap' }
    ];

    for (const d of depts) {
      await dbRun(
        'INSERT INTO departments (name, code, description, escalation_hours, icon) VALUES (?, ?, ?, ?, ?)',
        [d.name, d.code, d.desc, d.hours, d.icon]
      );
    }
  }

  const userCount = await dbGet('SELECT COUNT(*) as count FROM users');
  if (userCount.count === 0) {
    console.log('Seeding users...');
    const salt = bcrypt.genSaltSync(10);
    const passHashCM = bcrypt.hashSync('cm123', salt);
    const passHashOfficer = bcrypt.hashSync('officer123', salt);
    const passHashCitizen = bcrypt.hashSync('citizen123', salt);

    // Seed CM
    await dbRun(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      ['Rekha Gupta (Delhi CM Office)', 'cm@delhi.gov.in', '9100000001', passHashCM, 'cm']
    );

    // Get Department IDs to map officers
    const dbDepts = await dbAll('SELECT id, code FROM departments');
    const deptMap = {};
    dbDepts.forEach((d) => { deptMap[d.code] = d.id; });

    // Seed Officers
    const officers = [
      { name: 'Sanjay Kumar (Roads)', email: 'officer.roads@delhi.gov.in', dept: 'ROADS' },
      { name: 'Anjali Sharma (Water)', email: 'officer.water@delhi.gov.in', dept: 'WATER' },
      { name: 'Rajesh Gupta (Electricity)', email: 'officer.electricity@delhi.gov.in', dept: 'ELECTRICITY' },
      { name: 'Vikram Singh (Sanitation)', email: 'officer.sanitation@delhi.gov.in', dept: 'SANITATION' }
    ];

    for (const off of officers) {
      await dbRun(
        'INSERT INTO users (name, email, phone, password_hash, role, department_id) VALUES (?, ?, ?, ?, ?, ?)',
        [off.name, off.email, '9200000000', passHashOfficer, 'officer', deptMap[off.dept]]
      );
    }

    // Seed Citizen
    await dbRun(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      ['Vinayak Rathi', 'citizen@gmail.com', '9999999999', passHashCitizen, 'citizen']
    );

    // Seed News Updates
    console.log('Seeding news updates...');
    const news = [
      { title: 'CM Launch: JanSamadhan AI Portal goes Live', content: 'Delhi Government launches AI-based tracking systems to target local infrastructure challenges.', type: 'announcement' },
      { title: 'New 12-hour resolution SLA for Water Contamination', content: 'Delhi Jal Board introduces stricter guidelines to resolve water quality grievances within 12 hours.', type: 'policy' }
    ];
    for (const n of news) {
      await dbRun('INSERT INTO news_updates (title, content, type) VALUES (?, ?, ?)', [n.title, n.content, n.type]);
    }

    // Seed Initial Complaints
    console.log('Seeding complaints...');
    const complaints = [
      {
        title: 'Large Pothole on Ring Road near Lajpat Nagar',
        description: 'A massive pothole has formed on the main carriage way of Ring Road near Lajpat Nagar metro station. It is causing severe traffic congestion and poses a threat to two-wheelers. Needs urgent resurfacing.',
        citizenEmail: 'citizen@gmail.com',
        deptCode: 'ROADS',
        district: 'South Delhi',
        location: 'Ring Road, Lajpat Nagar, New Delhi',
        lat: 28.5683,
        lng: 77.2435,
        priority: 'high',
        status: 'assigned',
        aiCat: 'ROADS & INFRASTRUCTURE',
        aiPri: 'HIGH',
        sentiment: -0.6
      },
      {
        title: 'Water Leakage in Main Supply Pipeline',
        description: 'Clean drinking water is leaking from a cracked pipe on the side of Road No. 4 in Dwarka Sector 11. It has been leaking for the last 3 days, flooding the local street and wasting water.',
        citizenEmail: 'citizen@gmail.com',
        deptCode: 'WATER',
        district: 'South West Delhi',
        location: 'Dwarka Sector 11, near Metro Station',
        lat: 28.5835,
        lng: 77.0718,
        priority: 'medium',
        status: 'submitted',
        aiCat: 'DELHI JAL BOARD (WATER)',
        aiPri: 'MEDIUM',
        sentiment: -0.3
      },
      {
        title: 'Frequent Load Shedding in Karol Bagh area',
        description: 'Karol Bagh Block 12 is facing frequent power cuts lasting up to 4 hours daily. There is no prior warning or schedule shared by BSES. Summer heat is making it intolerable.',
        citizenEmail: 'citizen@gmail.com',
        deptCode: 'ELECTRICITY',
        district: 'Central Delhi',
        location: 'Block 12, Karol Bagh, Delhi',
        lat: 28.6514,
        lng: 77.1907,
        priority: 'medium',
        status: 'resolved',
        aiCat: 'POWER & ELECTRICITY (BSES/NDPL)',
        aiPri: 'MEDIUM',
        sentiment: -0.5,
        rating: 5,
        remarks: 'Power has been stabilized and transformer capacity upgraded.'
      }
    ];

    const citizenRow = await dbGet("SELECT id FROM users WHERE email = 'citizen@gmail.com'");
    for (const c of complaints) {
      const deptRow = await dbGet('SELECT id, escalation_hours FROM departments WHERE code = ?', [c.deptCode]);
      const slaExp = new Date();
      slaExp.setHours(slaExp.getHours() + (deptRow ? deptRow.escalation_hours : 24));

      const res = await dbRun(
        `INSERT INTO complaints 
        (title, description, citizen_id, department_id, district, location, latitude, longitude, priority, status, ai_category_predicted, ai_priority_predicted, sentiment_score, rating, feedback_remarks, sla_expiration)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          c.title,
          c.description,
          citizenRow.id,
          deptRow.id,
          c.district,
          c.location,
          c.lat,
          c.lng,
          c.priority,
          c.status,
          c.aiCat,
          c.aiPri,
          c.sentiment,
          c.rating || null,
          c.remarks || null,
          slaExp.toISOString()
        ]
      );

      // Create history
      await dbRun(
        'INSERT INTO complaint_history (complaint_id, action_by_user_id, previous_status, new_status, remarks) VALUES (?, ?, ?, ?, ?)',
        [res.lastID, citizenRow.id, null, 'submitted', 'Grievance submitted by citizen']
      );

      if (c.status !== 'submitted') {
        const offRow = await dbGet('SELECT id FROM users WHERE role = ? AND department_id = ?', ['officer', deptRow.id]);
        if (offRow) {
          await dbRun(
            'INSERT INTO complaint_history (complaint_id, action_by_user_id, previous_status, new_status, remarks) VALUES (?, ?, ?, ?, ?)',
            [res.lastID, offRow.id, 'submitted', c.status, `Complaint status updated to ${c.status}`]
          );
        }
      }
    }
  }

  // Seed admin user specifically if not exists
  try {
    const adminExists = await dbGet("SELECT id FROM users WHERE role = 'admin'");
    if (!adminExists) {
      console.log('Seeding admin user...');
      const salt = bcrypt.genSaltSync(10);
      const passHashAdmin = bcrypt.hashSync('admin123', salt);
      await dbRun(
        'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
        ['System Administrator', 'admin@delhi.gov.in', '9100000002', passHashAdmin, 'admin']
      );
    }
  } catch (e) {
    console.error('Error seeding admin user:', e);
  }

  console.log('Database Initialization Complete.');
}

export default db;
