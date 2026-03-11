import express from 'express';
import mysql from 'mysql2/promise';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import cors from 'cors';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// upload folder
const uploadDir = path.join(process.cwd(), "data", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept images, audio, video, and cursor files
    const allowedTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/ogg',
      'video/mp4',
      'video/webm',
      'video/ogg',
      'image/x-icon',
      'image/vnd.microsoft.icon',
      'image/x-win-bitmap'
    ];
    
    // Also check file extension
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.mp3', '.wav', '.ogg', '.mp4', '.webm', '.cur', '.ico', '.bmp'];
    const fileExtension = path.extname(file.originalname).toLowerCase();
    
    if (allowedTypes.includes(file.mimetype) || allowedExtensions.includes(fileExtension)) {
      cb(null, true);
    } else {
      console.log('Rejected file:', file.originalname, 'Mimetype:', file.mimetype, 'Extension:', fileExtension);
      cb(new Error('Invalid file type. Allowed types: images, audio, video, .cur files'));
    }
  },
  onError: (err, next) => {
    console.error('Multer error:', err);
    next(err);
  }
});

// MySQL pool
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 10
});

// Test DB connection
pool.getConnection()
  .then(conn => {
    console.log("✅ Database connected");
    conn.release();
  })
  .catch(err => {
    console.error("❌ Database connection failed:", err.message);
  });

function authenticate(req, res, next) {
  const auth = req.headers.authorization?.split(" ")[1];
  if (!auth) return res.status(401).end();

  try {
    req.user = jwt.verify(auth, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).end();
  }
}

/* =========================
   AUTH
========================= */

app.post("/api/auth/register", async (req, res) => {

  try {

    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: "Missing fields" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {

      const [userResult] = await connection.execute(
        "INSERT INTO users (username,email,password) VALUES (?,?,?)",
        [username, email, hashedPassword]
      );

      const userId = userResult.insertId;

      const [profileResult] = await connection.execute(
        "INSERT INTO profiles (user_id, username, display_name, email) VALUES (?,?,?,?)",
        [userId, username, username, email]
      );

      const profileId = profileResult.insertId;
      
      // Also create empty profile customization
      const [customizationResult] = await connection.execute(
        "INSERT INTO profile_customization (user_id) VALUES (?)",
        [userId]
      );

      await connection.commit();

      const token = jwt.sign(
        { sub: userId.toString(), email },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
      );

      res.json({ token });

    } catch (error) {

      await connection.rollback();

      if (error.code === "ER_DUP_ENTRY") {
        return res.status(400).json({ error: "User already exists" });
      }

      throw error;

    } finally {
      connection.release();
    }

  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ error: "Internal server error" });
  }

});


app.post("/api/auth/login", async (req, res) => {

  try {

    const { email, password } = req.body;
    console.log("Login attempt:", { email, password: password ? '***' : 'undefined' });

    const [rows] = await pool.execute(
      "SELECT * FROM users WHERE email=?",
      [email]
    );

    const user = rows[0];
    console.log("User found:", user ? 'yes' : 'no');

    if (!user) {
      console.log("User not found");
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Compare hashed password
    console.log("Comparing password...");
    const isValidPassword = await bcrypt.compare(password, user.password);
    console.log("Password valid:", isValidPassword);
    
    if (!isValidPassword) {
      console.log("Invalid password");
      return res.status(401).json({ error: "Invalid credentials" });
    }

    console.log("Creating token...");
    const token = jwt.sign(
      { sub: user.id.toString(), email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    console.log("Login successful");
    res.json({ token });

  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Internal server error" });
  }

});

/* =========================
   PROFILES
========================= */

app.get("/api/profiles/me", authenticate, async (req, res) => {

  try {

    const userId = req.user.sub;

    const [rows] = await pool.execute(
      "SELECT * FROM profiles WHERE user_id=?",
      [userId]
    );

    res.json(rows[0] || null);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }

});


app.get("/api/profiles/:username", async (req, res) => {

  try {

    const { username } = req.params;
    console.log("Searching for profile with username:", username);

    const [rows] = await pool.execute(
      "SELECT * FROM profiles WHERE username=?",
      [username]
    );

    console.log("Found profiles:", rows.length);

    if (rows.length === 0) {
      // Check what usernames do exist
      const [allProfiles] = await pool.execute("SELECT username, user_id FROM profiles LIMIT 10");
      console.log("Available usernames:", allProfiles.map(p => ({ username: p.username, user_id: p.user_id })));
      return res.status(404).json({ error: "Profile not found" });
    }

    console.log("Returning profile:", rows[0]);
    res.json(rows[0]);

  } catch (error) {
    console.error("Profile fetch error:", error);
    res.status(500).json({ error: "Internal server error" });
  }

});

app.put("/api/profiles/me", authenticate, async (req, res) => {

  try {

    const userId = req.user.sub;

    const { username, display_name, description, avatar_url } = req.body;

    // Convert undefined to null for SQL
    const safeUsername = username ?? null;
    const safeDisplayName = display_name ?? null;
    const safeDescription = description ?? null;
    const safeAvatarUrl = avatar_url ?? null;

    const [existing] = await pool.execute(
      "SELECT * FROM profiles WHERE user_id=?",
      [userId]
    );

    if (existing.length === 0) {

      const [result] = await pool.execute(
        "INSERT INTO profiles (user_id,username,display_name,description,avatar_url) VALUES (?,?,?,?,?)",
        [userId, safeUsername, safeDisplayName, safeDescription, safeAvatarUrl]
      );

    } else {

      // Build dynamic UPDATE query - only update fields that are provided
      const updates = [];
      const values = [];
      
      if (username !== undefined) {
        updates.push("username=?");
        values.push(username);
      }
      if (display_name !== undefined) {
        updates.push("display_name=?");
        values.push(display_name);
      }
      if (description !== undefined) {
        updates.push("description=?");
        values.push(description);
      }
      if (avatar_url !== undefined) {
        updates.push("avatar_url=?");
        values.push(avatar_url);
      }
      
      if (updates.length > 0) {
        const updateQuery = `UPDATE profiles SET ${updates.join(',')} WHERE user_id=?`;
        values.push(userId);
        await pool.execute(updateQuery, values);
      }

    }

    res.sendStatus(204);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }

});


// Additional API routes added to keep index.js in sync with the TypeScript version

// Uploads list + delete
app.get('/api/uploads', authenticate, async (req, res) => {
  try {
    const userId = req.user.sub;
    // Check if table exists, if not create it
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS uploaded_files (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        original_name VARCHAR(255) NOT NULL,
        file_size INT NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        storage_path TEXT NOT NULL,
        public_url TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    
    const [rows] = await pool.execute('SELECT * FROM uploaded_files WHERE user_id = ? ORDER BY created_at DESC', [userId]);
    res.json(rows);
  } catch (error) {
    console.error("Uploads error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.delete('/api/uploads/:id', authenticate, async (req, res) => {
  try {
    const fileId = req.params.id;
    const [rows] = await pool.execute('SELECT storage_path FROM uploaded_files WHERE id = ?', [fileId]);
    const file = rows[0];
    if (file) {
      fs.unlinkSync(file.storage_path);
    }
    await pool.execute('DELETE FROM uploaded_files WHERE id = ?', [fileId]);
    res.sendStatus(204);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Social links CRUD (GET with query, PUT, DELETE)
app.get('/api/social-links', async (req, res) => {
  try {
    const userId = req.query.userId;
    if (!userId) {
      return res.status(400).json({ error: 'userId required' });
    }
    const [rows] = await pool.execute('SELECT * FROM social_links WHERE user_id = ? ORDER BY display_order', [userId]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/social-links/:id', authenticate, async (req, res) => {
  try {
    const linkId = req.params.id;
    const { url, display_order } = req.body;
    await pool.execute('UPDATE social_links SET url = ?, display_order = ? WHERE id = ?', [url, display_order || 0, linkId]);
    res.sendStatus(204);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/social-links/:id', authenticate, async (req, res) => {
  try {
    const linkId = req.params.id;
    await pool.execute('DELETE FROM social_links WHERE id = ?', [linkId]);
    res.sendStatus(204);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Badges endpoints
app.get('/api/badges', async (req, res) => {
  const [rows] = await pool.execute('SELECT * FROM badges ORDER BY name');
  res.json(rows);
});

app.get('/api/user-badges', authenticate, async (req, res) => {
  try {
    const userId = req.user.sub;
    const [rows] = await pool.execute(`
      SELECT ub.*, b.name, b.description, b.icon, b.color, b.is_premium 
      FROM user_badges ub 
      JOIN badges b ON ub.badge_id = b.id 
      WHERE ub.user_id = ? AND ub.enabled = true
    `, [userId]);
    res.json(rows);
  } catch (error) {
    console.error('Get user badges error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/user-badges', authenticate, async (req, res) => {
  try {
    const userId = req.user.sub;
    const { badgeId } = req.body;
    if (!badgeId) return res.status(400).json({ error: 'badgeId required' });
    
    // Get badge info to check if it's premium
    const [badgeInfo] = await pool.execute('SELECT * FROM badges WHERE id = ?', [badgeId]);
    if (badgeInfo.length === 0) {
      return res.status(404).json({ error: 'Badge not found' });
    }
    
    const badge = badgeInfo[0];
    
    // Check if badge is premium and user has premium
    if (badge.is_premium) {
      const [profile] = await pool.execute('SELECT is_premium FROM profiles WHERE user_id = ?', [userId]);
      if (profile.length === 0 || !profile[0].is_premium) {
        return res.status(403).json({ error: 'Premium badge requires premium subscription' });
      }
    }
    
    // Check if user already has this badge
    const [existing] = await pool.execute(
      'SELECT * FROM user_badges WHERE user_id = ? AND badge_id = ?',
      [userId, badgeId]
    );
    
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Badge already owned' });
    }
    
    await pool.execute(
      'INSERT INTO user_badges (user_id, badge_id, enabled) VALUES (?,?,?)',
      [userId, badgeId, true]
    );
    
    res.status(201).end();
  } catch (error) {
    console.error('Add user badge error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/user-badges/:id', authenticate, async (req, res) => {
  try {
    const userId = req.user.sub;
    const badgeId = req.params.id;
    await pool.execute('DELETE FROM user_badges WHERE user_id = ? AND badge_id = ?', [userId, badgeId]);
    res.sendStatus(204);
  } catch (error) {
    console.error("Delete user badge error:", error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Analytics
app.get('/api/analytics/views', authenticate, async (req, res) => {
  const userId = req.query.userId;
  if (!userId) return res.status(400).json({ error: 'userId required' });
  const [rows] = await pool.execute('SELECT * FROM profile_views WHERE profile_user_id = ? ORDER BY created_at DESC', [userId]);
  res.json(rows);
});


/* =========================
   PROFILE CUSTOMIZATION
========================= */

app.get("/api/profile-customization/:userId", authenticate, async (req, res) => {

  try {

    const { userId } = req.params;
    console.log("Profile customization GET - Requested userId:", userId, typeof userId);
    console.log("Profile customization GET - Authenticated user:", req.user);
    console.log("Profile customization GET - req.user.sub:", req.user.sub, typeof req.user.sub);

    if (req.user.sub !== userId) {
      console.log("Forbidden: req.user.sub !== userId", req.user.sub, typeof req.user.sub, "!==", userId, typeof userId);
      return res.status(403).json({ error: "Forbidden" });
    }

    const [rows] = await pool.execute(
      "SELECT * FROM profile_customization WHERE user_id=?",
      [userId]
    );

    res.json(rows[0] || null);

  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }

});


app.put("/api/profile-customization/:userId", authenticate, async (req, res) => {

  try {

    const { userId } = req.params;
    console.log("Profile customization PUT - Requested userId:", userId, typeof userId);
    console.log("Profile customization PUT - Authenticated user:", req.user);
    console.log("Profile customization PUT - req.user.sub:", req.user.sub, typeof req.user.sub);

    if (req.user.sub !== userId) {
      console.log("Forbidden: req.user.sub !== userId", req.user.sub, typeof req.user.sub, "!==", userId, typeof userId);
      return res.status(403).json({ error: "Forbidden" });
    }

    const customization = req.body;
    console.log("Profile customization PUT - Customization data:", customization);

    const [existing] = await pool.execute(
      "SELECT * FROM profile_customization WHERE user_id=?",
      [userId]
    );

    console.log("Profile customization PUT - Existing customization:", existing.length);

    if (existing.length === 0) {

      const [result] = await pool.execute(
        "INSERT INTO profile_customization (user_id) VALUES (?)",
        [userId]
      );
      console.log("Profile customization PUT - Created new customization with ID:", result.insertId);
    } else {
      // Update existing customization
      const setClause = Object.keys(customization).map(key => `${key} = ?`).join(', ');
      const values = Object.values(customization);
      
      console.log("Profile customization PUT - UPDATE query:", setClause);
      console.log("Profile customization PUT - UPDATE values:", values);
      
      if (setClause.length === 0) {
        console.log("Profile customization PUT - No fields to update");
        res.sendStatus(204);
        return;
      }
      
      await pool.execute(`UPDATE profile_customization SET ${setClause} WHERE user_id = ?`, 
        [...values, userId]);
      
      console.log("Profile customization PUT - Updated existing customization");
    }

    res.sendStatus(204);

  } catch (error) {
    console.error("Profile customization PUT error:", error);
    console.error("Error details:", {
      message: error.message,
      code: error.code,
      sqlMessage: error.sqlMessage,
      sqlState: error.sqlState
    });
    res.status(500).json({ 
      error: "Internal server error",
      details: error.message,
      sqlError: error.sqlMessage 
    });
  }

});

/* =========================
   SOCIAL LINKS
========================= */

app.post("/api/social-links", authenticate, async (req, res) => {

  try {

    const userId = req.user.sub;

    const { platform, url, display_order } = req.body;

    const [result] = await pool.execute(
      "INSERT INTO social_links (user_id,platform,url,display_order) VALUES (?,?,?,?)",
      [userId, platform, url, display_order || 0]
    );

    res.json({
      id: result.insertId,
      platform,
      url,
      display_order
    });

  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }

});

/* =========================
   FILE UPLOADS
========================= */

/**
 * Upload a file to the server.
 * 
 * @api {post} /api/uploads Upload a file
 * @apiName UploadFile
 * @apiGroup FileUploads
 * 
 * @apiParam {File} file The file to upload.
 * 
 * @apiSuccess {Object} file The uploaded file.
 * @apiSuccess {Number} file.id The ID of the uploaded file.
 * @apiSuccess {String} file.publicUrl The public URL of the uploaded file.
 * @apiSuccess {String} file.filename The filename of the uploaded file.
 * @apiSuccess {String} file.originalName The original name of the uploaded file.
 * @apiSuccess {Number} file.size The size of the uploaded file.
 * @apiSuccess {String} file.mimetype The MIME type of the uploaded file.
 */

app.post("/api/uploads", authenticate, upload.single("file"), async (req, res) => {

  try {
    
    console.log("Upload request received");
    
    if (!req.file) {
      console.log("No file in request");
      return res.status(400).json({ error: "No file provided" });
    }

    const file = req.file;
    const userId = req.user.sub;
    
    console.log("File details:", {
      originalname: file.originalname,
      filename: file.filename,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path
    });

    const [result] = await pool.execute(
      "INSERT INTO uploaded_files (user_id,file_name,original_name,file_size,mime_type,storage_path,public_url) VALUES (?,?,?,?,?,?,?)",
      [
        userId,
        file.filename,
        file.originalname,
        file.size,
        file.mimetype,
        file.path,
        `/uploads/${file.filename}`
      ]
    );

    console.log("File saved to database with ID:", result.insertId);

    res.json({
      id: result.insertId,
      publicUrl: `/uploads/${file.filename}`,
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
      mimetype: file.mimetype
    });

  } catch (error) {
    console.error("Upload error:", error);
    
    // If file was uploaded but database insert failed, clean up the file
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
        console.log("Cleaned up file after database error:", req.file.path);
      } catch (cleanupError) {
        console.error("Failed to clean up file:", cleanupError);
      }
    }
    
    res.status(500).json({ 
      error: "Upload failed", 
      details: error.message 
    });
  }

});

/* =========================
   STATIC
========================= */

app.use("/uploads", express.static(uploadDir));

// Add badge verification system
app.post('/api/request-badge', authenticate, async (req, res) => {
  try {
    const userId = req.user.sub;
    const { badgeId } = req.body;
    
    // Check if badge requires verification
    const [badgeRows] = await pool.execute(
      'SELECT * FROM badges WHERE id = ?',
      [badgeId]
    );
    const badge = badgeRows[0];
    
    if (!badge) {
      return res.status(404).json({ error: 'Badge not found' });
    }
    
    // Check if badge is developer/early supporter
    if (badge?.badge_type === 'developer') {
      console.log("Badge is developer, checking owner status...");
      if (req.user.sub !== '1') {
        console.log("User is not owner, blocking...");
        return res.status(403).json({ error: 'Only owner can request this badge' });
      }
    }
    
    if (badge?.badge_type === 'early_supporter') {
      console.log("Badge is early supporter, checking email verification...");
      // Check if user has verified email
      const [userRows] = await pool.execute(
        'SELECT email_verified FROM users WHERE id = ?',
        [userId]
      );
      const user = userRows[0];
      
      if (!user.email_verified) {
        console.log("User is not email verified, blocking...");
        return res.status(403).json({ error: 'Email verification required for this badge' });
      }
    }
    
    // Free badges can be used immediately
    if (badge.badge_type === 'free' || (!badge.badge_type && !badge.is_premium)) {
      return res.json({ 
        success: true, 
        message: 'Free badge activated',
        requiresVerification: false 
      });
    }
    
    // Premium/Developer/Admin/Early Supporter badges require verification
    const [existingRequest] = await pool.execute(
      'SELECT * FROM badge_verification_requests WHERE user_id = ? AND badge_id = ?',
      [userId, badgeId]
    );
    
    if (existingRequest.length > 0) {
      return res.json({ 
        success: false, 
        message: 'Badge already requested',
        status: existingRequest[0].status 
      });
    }
    
    // Create verification request
    await pool.execute(
      'INSERT INTO badge_verification_requests (user_id, badge_id, status) VALUES (?, ?, ?)',
      [userId, badgeId, 'pending']
    );
    
    res.json({ 
      success: true, 
      message: 'Badge verification request submitted',
      requiresVerification: true,
      status: 'pending'
    });
    
  } catch (error) {
    console.error('Request badge error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Approve badge verification (owner only)
app.post('/api/approve-badge', authenticate, async (req, res) => {
  try {
    const userId = req.user.sub;
    // Only owner can approve badges
    if (userId !== '1') {
      return res.status(403).json({ error: 'Only owner can approve badges' });
    }
    
    const { requestId, userId: targetUserId, badgeId } = req.body;
    
    // Update verification request
    await pool.execute(
      'UPDATE badge_verification_requests SET status = ?, approved_by = ?, approved_at = NOW() WHERE id = ?',
      ['approved', userId, requestId]
    );
    
    // Add badge to user
    await pool.execute(
      'INSERT INTO user_badges (user_id, badge_id, enabled) VALUES (?, ?, ?)',
      [targetUserId, badgeId, true]
    );
    
    res.json({ 
      success: true, 
      message: 'Badge approved and activated' 
    });
    
  } catch (error) {
    console.error('Approve badge error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// List verification requests (owner only)
app.get('/api/verification-requests', authenticate, async (req, res) => {
  try {
    const userId = req.user.sub;
    // Only owner can view requests
    if (userId !== '1') {
      return res.status(403).json({ error: 'Only owner can view verification requests' });
    }
    
    const [rows] = await pool.execute(`
      SELECT vr.*, u.username, u.email, b.name as badge_name, b.badge_type
      FROM badge_verification_requests vr
      JOIN users u ON vr.user_id = u.id
      JOIN badges b ON vr.badge_id = b.id
      ORDER BY vr.created_at DESC
    `);
    
    res.json(rows);
    
  } catch (error) {
    console.error('List verification requests error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
app.post('/api/create-user-roles-table', async (req, res) => {
  try {
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS user_roles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        role ENUM('admin', 'moderator') NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_role (user_id, role)
      )
    `);
    
    res.json({ success: true, message: 'User roles table created' });
  } catch (error) {
    console.error('Create user roles table error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create badge verification table
app.post('/api/create-badge-verification-table', async (req, res) => {
  try {
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS badge_verification_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        badge_id INT NOT NULL,
        status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
        requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        approved_by INT NULL,
        approved_at TIMESTAMP NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (badge_id) REFERENCES badges(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_badge (user_id, badge_id)
      )
    `);
    
    res.json({ success: true, message: 'Badge verification table created' });
  } catch (error) {
    console.error('Create badge verification table error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add admin role to user
app.post('/api/add-admin', authenticate, async (req, res) => {
  try {
    const requesterId = req.user.sub;
    // Only owner can add admin roles
    if (requesterId !== '1') {
      return res.status(403).json({ error: 'Only owner can add admin roles' });
    }
    
    const { userId } = req.body;
    
    // Add admin role to user
    await pool.execute(
      'INSERT INTO user_roles (user_id, role) VALUES (?, ?)',
      [userId, 'admin']
    );
    
    res.json({ success: true, message: 'Admin role added' });
  } catch (error) {
    console.error('Add admin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Remove admin role from user
app.post('/api/remove-admin', authenticate, async (req, res) => {
  try {
    const requesterId = req.user.sub;
    // Only owner can remove admin roles
    if (requesterId !== '1') {
      return res.status(403).json({ error: 'Only owner can remove admin roles' });
    }
    
    const { userId } = req.body;
    
    // Remove admin role from user
    await pool.execute(
      'DELETE FROM user_roles WHERE user_id = ? AND role = ?',
      [userId, 'admin']
    );
    
    res.json({ success: true, message: 'Admin role removed' });
  } catch (error) {
    console.error('Remove admin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// List all admins
app.get('/api/admins', authenticate, async (req, res) => {
  try {
    const requesterId = req.user.sub;
    // Only owner can view admins
    if (requesterId !== '1') {
      return res.status(403).json({ error: 'Only owner can view admins' });
    }
    
    const [rows] = await pool.execute(`
      SELECT u.id, u.username, u.email, ur.created_at as admin_since
      FROM users u
      JOIN user_roles ur ON u.id = ur.user_id
      WHERE ur.role = 'admin'
      ORDER BY ur.created_at DESC
    `);
    
    res.json(rows);
  } catch (error) {
    console.error('List admins error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add owner check endpoint
app.post('/api/check-owner', authenticate, async (req, res) => {
  try {
    const userId = req.user.sub;
    // Check if user is owner (user ID 1)
    const isOwner = userId === '1';
    res.json({ isOwner });
  } catch (error) {
    console.error('Check owner error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Database status endpoint
app.get('/api/db-status', async (req, res) => {
  try {
    const [tables] = await pool.execute('SHOW TABLES');
    const [userCount] = await pool.execute('SELECT COUNT(*) as count FROM users');
    const [profileCount] = await pool.execute('SELECT COUNT(*) as count FROM profiles');
    
    res.json({
      tables: tables.map(t => Object.values(t)[0]),
      userCount: userCount[0].count,
      profileCount: profileCount[0].count,
      status: 'connected'
    });
  } catch (error) {
    console.error('DB status error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Public profile customization endpoint
app.get('/api/public/profile-customization/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const [rows] = await pool.execute(
      'SELECT * FROM profile_customization WHERE user_id = ?',
      [userId]
    );
    res.json(rows[0] || {});
  } catch (error) {
    console.error('Public profile customization error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Public user badges endpoint
app.get('/api/public/user-badges/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const [rows] = await pool.execute(`
      SELECT ub.*, b.name, b.description, b.icon, b.color, b.is_premium 
      FROM user_badges ub 
      JOIN badges b ON ub.badge_id = b.id 
      WHERE ub.user_id = ? AND ub.enabled = true
    `, [userId]);
    res.json(rows);
  } catch (error) {
    console.error('Public user badges error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Profile views endpoint
app.post('/api/profile-views', async (req, res) => {
  try {
    const { profile_user_id, viewer_ip, user_agent, referrer, device_type } = req.body;
    
    await pool.execute(
      'INSERT INTO profile_views (profile_user_id, viewer_ip, user_agent, referrer, device_type) VALUES (?,?,?,?,?)',
      [profile_user_id, viewer_ip || req.ip, user_agent || req.get('User-Agent'), referrer || null, device_type || 'desktop']
    );
    
    res.status(201).json({ success: true });
  } catch (error) {
    console.error('Profile views error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* =========================
   SERVER
========================= */

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});

// Ensure profile exists endpoint
app.post('/api/ensure-profile', authenticate, async (req, res) => {
  try {
    const userId = req.user.sub;
    const { username, email } = req.body;
    
    console.log('Ensuring profile exists for user:', userId);
    
    // Check if profile exists
    const [existing] = await pool.execute(
      'SELECT * FROM profiles WHERE user_id = ?',
      [userId]
    );
    
    if (existing.length === 0) {
      // Create profile
      const [profileResult] = await pool.execute(
        'INSERT INTO profiles (user_id, username, display_name, email) VALUES (?,?,?,?)',
        [userId, username, username, email]
      );
      console.log('Created missing profile with ID:', profileResult.insertId);
      res.json({ success: true, created: true, profileId: profileResult.insertId });
    } else {
      console.log('Profile already exists:', existing[0]);
      res.json({ success: true, created: false, profile: existing[0] });
    }
  } catch (error) {
    console.error('Ensure profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add owner check endpoint
app.post('/api/check-owner', authenticate, async (req, res) => {
  try {
    const userId = req.user.sub;
    // Check if user is owner (user ID 1)
    const isOwner = userId === '1';
    res.json({ isOwner });
  } catch (error) {
    console.error('Check owner error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
app.get('/api/db-status', async (req, res) => {
  try {
    const [tables] = await pool.execute('SHOW TABLES');
    const [userCount] = await pool.execute('SELECT COUNT(*) as count FROM users');
    const [profileCount] = await pool.execute('SELECT COUNT(*) as count FROM profiles');
    
    res.json({
      tables: tables.map(t => Object.values(t)[0]),
      userCount: userCount[0].count,
      profileCount: profileCount[0].count,
      status: 'connected'
    });
  } catch (error) {
    console.error('DB status error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update badges table structure
app.post('/api/update-badges-structure', async (req, res) => {
  try {
    // Add badge_type column if it doesn't exist
    await pool.execute(`
      ALTER TABLE badges 
      ADD COLUMN badge_type ENUM('free', 'premium', 'developer', 'early_supporter') DEFAULT 'free'
    `);
    
    // Add admin_only column if it doesn't exist
    await pool.execute(`
      ALTER TABLE badges 
      ADD COLUMN admin_only BOOLEAN DEFAULT FALSE
    `);
    
    // Update some badges to be premium
    await pool.execute(`
      UPDATE badges SET is_premium = TRUE WHERE id IN (1, 2, 3)
    `);
    
    res.json({ success: true, message: 'Badges table updated with premium badges' });
  } catch (error) {
    console.error('Update badges structure error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Fix profile username endpoint
app.post('/api/fix-profile-username', authenticate, async (req, res) => {
  try {
    const userId = req.user.sub;
    const { username } = req.body;
    
    console.log('Fixing profile username for user:', userId, 'to:', username);
    
    // Update profile username
    await pool.execute(
      'UPDATE profiles SET username = ? WHERE user_id = ?',
      [username, userId]
    );
    
    res.json({ success: true, message: 'Profile username updated' });
  } catch (error) {
    console.error('Fix profile username error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* =========================
   ERROR HANDLERS
========================= */

app.use((err, req, res, next) => {
  console.error("Global error:", err);
  res.status(500).json({ error: "Internal server error" });
});

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});