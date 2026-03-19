const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const dotenv = require('dotenv');

dotenv.config();

// POST /auth/login — สำหรับ login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // ตรวจว่ากรอกข้อมูลครบไหม
        if (!username || !password) {
            throw { statusCode: 400, message: 'กรุณากรอก username และ password' };
        }

        // ดึง user จาก DB พร้อมชื่อแผนก
        const [rows] = await pool.query(
            `SELECT users.*, departments.name AS department_name 
             FROM users 
             JOIN departments ON users.department_id = departments.id
             WHERE users.username = ?`,
            [username]
        );

        // ถ้าไม่เจอ user
        if (rows.length === 0) {
            throw { statusCode: 401, message: 'username หรือ password ไม่ถูกต้อง' };
        }

        const user = rows[0];

        // เปรียบเทียบ password ที่พิมพ์มากับ hash ใน DB
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            throw { statusCode: 401, message: 'username หรือ password ไม่ถูกต้อง' };
        }

        // สร้าง JWT token โดยใส่ข้อมูล user ลงไปใน payload
        const token = jwt.sign(
            {
                id: user.id,
                username: user.username,
                role: user.role,
                full_name: user.full_name,
                department_id: user.department_id,
                department_name: user.department_name
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h' } // token หมดอายุใน 8 ชั่วโมง
        );

        res.json({
            message: 'login สำเร็จ',
            token,
            user: {
                id: user.id,
                username: user.username,
                full_name: user.full_name,
                role: user.role,
                department_name: user.department_name
            }
        });

    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ message: error.message || 'เกิดข้อผิดพลาด' });
    }
});

module.exports = router;
