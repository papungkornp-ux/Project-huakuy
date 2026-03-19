const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../db');
const verifyToken = require('../middleware/authMiddleware');

// middleware ตรวจว่าเป็น admin เท่านั้น
const verifyAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'เฉพาะ admin เท่านั้น' });
    }
    next();
};

// GET /users — ดู user ทั้งหมด (admin only)
router.get('/', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT users.id, users.username, users.full_name, users.role, 
                    users.created_at, departments.name AS department_name
             FROM users
             JOIN departments ON users.department_id = departments.id
             ORDER BY users.created_at DESC`
        );
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET /users/departments — ดึงรายชื่อแผนกสำหรับ dropdown
router.get('/departments', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM departments');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST /users — สร้าง user ใหม่ (admin only)
router.post('/', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { username, password, full_name, role, department_id } = req.body;

        // validate
        if (!username || !password || !full_name || !role || !department_id) {
            throw { statusCode: 400, message: 'กรุณากรอกข้อมูลให้ครบถ้วน' };
        }

        // ตรวจว่า username ซ้ำไหม
        const [existing] = await pool.query(
            'SELECT id FROM users WHERE username = ?', [username]
        );
        if (existing.length > 0) {
            throw { statusCode: 400, message: 'username นี้มีอยู่แล้ว' };
        }

        // hash password ก่อน insert
        const hashedPassword = await bcrypt.hash(password, 10);

        await pool.query(
            'INSERT INTO users (username, password, full_name, role, department_id) VALUES (?, ?, ?, ?, ?)',
            [username, hashedPassword, full_name, role, department_id]
        );

        res.status(201).json({ message: 'สร้าง user สำเร็จ' });

    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ message: error.message });
    }
});

// DELETE /users/:id — ลบ user (admin only)
router.delete('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        // ป้องกัน admin ลบตัวเอง
        if (parseInt(id) === req.user.id) {
            throw { statusCode: 400, message: 'ไม่สามารถลบบัญชีตัวเองได้' };
        }

        const [result] = await pool.query(
            'DELETE FROM users WHERE id = ?', [id]
        );
        if (result.affectedRows === 0) {
            throw { statusCode: 404, message: 'ไม่พบ user' };
        }

        res.json({ message: 'ลบ user สำเร็จ' });

    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ message: error.message });
    }
});

module.exports = router;