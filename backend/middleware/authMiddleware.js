const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config();

// middleware คือฟังก์ชันที่รันก่อนถึง route จริง
// ทำหน้าที่ตรวจว่ามี token ถูกต้องไหม ก่อนจะให้เข้าถึงข้อมูลได้
const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // ตัด "Bearer " ออก เหลือแค่ token

    if (!token) {
        return res.status(401).json({ message: 'กรุณา login ก่อน' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded; // แนบข้อมูล user ไว้ใน req เพื่อให้ route ถัดไปใช้ได้
        next(); // ผ่านแล้ว ไปต่อได้เลย
    } catch (error) {
        return res.status(403).json({ message: 'Token ไม่ถูกต้องหรือหมดอายุ' });
    }
};

module.exports = verifyToken;
