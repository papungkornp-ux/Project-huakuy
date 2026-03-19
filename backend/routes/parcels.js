const express = require('express');
const router = express.Router();
const pool = require('../db');
const verifyToken = require('../middleware/authMiddleware');

// สร้าง tracking number อัตโนมัติ เช่น PCL-20250319-0001
const generateTrackingNumber = (id) => {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const seq = String(id).padStart(4, '0');
    return `PCL-${date}-${seq}`;
};

// GET /parcels — ดูพัสดุตาม role
router.get('/', verifyToken, async (req, res) => {
    try {
        const search = req.query.search || '';
        const { id, role } = req.user;

        let roleCondition = '';
        let roleParams = [];

        if (role === 'sender') {
            roleCondition = 'AND parcels.sender_id = ?';
            roleParams = [id];
        } else if (role === 'receiver') {
            roleCondition = 'AND parcels.receiver_id = ?';
            roleParams = [id];
        }

        const [rows] = await pool.query(
            `SELECT parcels.*, 
                    sender.full_name AS sender_name,
                    receiver.full_name AS receiver_name,
                    dept_s.name AS sender_dept,
                    dept_r.name AS receiver_dept
             FROM parcels
             JOIN users AS sender ON parcels.sender_id = sender.id
             JOIN users AS receiver ON parcels.receiver_id = receiver.id
             JOIN departments AS dept_s ON sender.department_id = dept_s.id
             JOIN departments AS dept_r ON receiver.department_id = dept_r.id
             WHERE (parcels.tracking_number LIKE ?
                OR sender.full_name LIKE ?
                OR receiver.full_name LIKE ?)
             ${roleCondition}
             ORDER BY parcels.created_at DESC`,
            [`%${search}%`, `%${search}%`, `%${search}%`, ...roleParams]
        );
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET /parcels/receivers — ดึงรายชื่อ receiver สำหรับ dropdown
router.get('/receivers', verifyToken, async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT users.id, users.full_name, departments.name AS department_name
             FROM users
             JOIN departments ON users.department_id = departments.id
             WHERE users.role = 'receiver'`
        );
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET /parcels/:id — ดูพัสดุ 1 ชิ้น พร้อม log ประวัติ
router.get('/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        const [parcels] = await pool.query(
            `SELECT parcels.*, 
                    sender.full_name AS sender_name,
                    receiver.full_name AS receiver_name
             FROM parcels
             JOIN users AS sender ON parcels.sender_id = sender.id
             JOIN users AS receiver ON parcels.receiver_id = receiver.id
             WHERE parcels.id = ?`,
            [id]
        );

        if (parcels.length === 0) {
            throw { statusCode: 404, message: 'ไม่พบพัสดุ' };
        }

        const [logs] = await pool.query(
            `SELECT parcel_logs.*, users.full_name AS changed_by_name
             FROM parcel_logs
             JOIN users ON parcel_logs.changed_by = users.id
             WHERE parcel_logs.parcel_id = ?
             ORDER BY parcel_logs.changed_at ASC`,
            [id]
        );

        res.json({ ...parcels[0], logs });

    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ message: error.message });
    }
});

// POST /parcels — สร้างพัสดุใหม่ (เฉพาะ sender)
router.post('/', verifyToken, async (req, res) => {
    try {
        if (req.user.role !== 'sender') {
            throw { statusCode: 403, message: 'เฉพาะ sender เท่านั้นที่สร้างพัสดุได้' };
        }

        const { receiver_id, description } = req.body;

        if (!receiver_id) {
            throw { statusCode: 400, message: 'กรุณาเลือกผู้รับ' };
        }

        const [receivers] = await pool.query(
            'SELECT * FROM users WHERE id = ? AND role = ?',
            [receiver_id, 'receiver']
        );
        if (receivers.length === 0) {
            throw { statusCode: 404, message: 'ไม่พบผู้รับ' };
        }

        const [result] = await pool.query(
            'INSERT INTO parcels (tracking_number, description, sender_id, receiver_id, status) VALUES (?, ?, ?, ?, ?)',
            ['TEMP', description || '', req.user.id, receiver_id, 'pending']
        );

        const newId = result.insertId;
        const trackingNumber = generateTrackingNumber(newId);

        await pool.query(
            'UPDATE parcels SET tracking_number = ? WHERE id = ?',
            [trackingNumber, newId]
        );

        await pool.query(
            'INSERT INTO parcel_logs (parcel_id, status, note, changed_by) VALUES (?, ?, ?, ?)',
            [newId, 'pending', 'สร้างรายการส่งพัสดุ', req.user.id]
        );

        res.status(201).json({
            message: 'สร้างรายการพัสดุสำเร็จ',
            tracking_number: trackingNumber,
            parcel_id: newId
        });

    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ message: error.message });
    }
});

// PATCH /parcels/:id/status — อัปเดตสถานะพัสดุ
router.patch('/:id/status', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { note } = req.body;
        const role = req.user.role;

        const [parcels] = await pool.query(
            'SELECT * FROM parcels WHERE id = ?', [id]
        );
        if (parcels.length === 0) {
            throw { statusCode: 404, message: 'ไม่พบพัสดุ' };
        }

        const parcel = parcels[0];

        let newStatus;
        if (role === 'sender' && parcel.status === 'pending') {
            newStatus = 'in_transit';
        } else if (role === 'receiver' && parcel.status === 'in_transit') {
            newStatus = 'delivered';
        } else {
            throw { statusCode: 403, message: 'ไม่สามารถเปลี่ยนสถานะนี้ได้' };
        }

        await pool.query(
            'UPDATE parcels SET status = ? WHERE id = ?',
            [newStatus, id]
        );

        await pool.query(
            'INSERT INTO parcel_logs (parcel_id, status, note, changed_by) VALUES (?, ?, ?, ?)',
            [id, newStatus, note || '', req.user.id]
        );

        res.json({ message: `อัปเดตสถานะเป็น ${newStatus} สำเร็จ` });

    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ message: error.message });
    }
});

module.exports = router;