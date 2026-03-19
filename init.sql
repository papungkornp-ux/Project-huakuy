SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

CREATE DATABASE IF NOT EXISTS parceldb;
USE parceldb;

-- แผนกภายในองค์กร
CREATE TABLE departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ผู้ใช้งานระบบ
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role ENUM('admin', 'sender', 'receiver') NOT NULL,
    department_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- รายการพัสดุ
CREATE TABLE parcels (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tracking_number VARCHAR(20) NOT NULL UNIQUE,
    description TEXT,
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    status ENUM('pending', 'in_transit', 'delivered') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
);

-- ประวัติสถานะพัสดุ
CREATE TABLE parcel_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    parcel_id INT NOT NULL,
    status ENUM('pending', 'in_transit', 'delivered') NOT NULL,
    note TEXT,
    changed_by INT NOT NULL,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parcel_id) REFERENCES parcels(id),
    FOREIGN KEY (changed_by) REFERENCES users(id)
);

-- seed departments
INSERT INTO departments (name) VALUES
    ('ฝ่ายจัดส่ง'),
    ('ฝ่ายบัญชี'),
    ('ฝ่ายไอที'),
    ('ฝ่ายบุคคล');

-- seed users (password ทุก account คือ 1234)
INSERT INTO users (username, password, full_name, role, department_id) VALUES
    ('admin',     '$2a$10$uN7kzCGjlaGI3GTKnxs3.Ow2t59S4QmRkMIPg3REUuSRPLnoaXp1K', 'ผู้ดูแลระบบ',    'admin',    1),
    ('sender1',   '$2a$10$uN7kzCGjlaGI3GTKnxs3.Ow2t59S4QmRkMIPg3REUuSRPLnoaXp1K', 'สมชาย ส่งดี',    'sender',   1),
    ('sender2',   '$2a$10$uN7kzCGjlaGI3GTKnxs3.Ow2t59S4QmRkMIPg3REUuSRPLnoaXp1K', 'สมหญิง ส่งเร็ว', 'sender',   3),
    ('receiver1', '$2a$10$uN7kzCGjlaGI3GTKnxs3.Ow2t59S4QmRkMIPg3REUuSRPLnoaXp1K', 'วิชัย รับครบ',   'receiver', 2),
    ('receiver2', '$2a$10$uN7kzCGjlaGI3GTKnxs3.Ow2t59S4QmRkMIPg3REUuSRPLnoaXp1K', 'วิไล รับเร็ว',   'receiver', 4);