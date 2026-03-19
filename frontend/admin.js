const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user'));

// guard — ถ้าไม่มี token หรือไม่ใช่ admin ให้กลับไป dashboard
if (!token || !user) {
    window.location.href = 'login.html';
}
if (user.role !== 'admin') {
    window.location.href = 'dashboard.html';
}

document.getElementById('user-info').innerText = `${user.full_name} (${user.role})`;

const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString('th-TH');
};

// โหลดแผนกมาใส่ dropdown
const loadDepartments = async () => {
    try {
        const response = await axios.get('http://localhost:8000/users/departments', {
            headers: { Authorization: `Bearer ${token}` }
        });

        const select = document.querySelector('select[name=department_id]');
        response.data.forEach(d => {
            const option = document.createElement('option');
            option.value = d.id;
            option.innerText = d.name;
            select.appendChild(option);
        });

    } catch (error) {
        console.error('โหลดแผนกไม่สำเร็จ', error);
    }
};

// โหลดรายชื่อ user ทั้งหมด
const loadUsers = async () => {
    const tbody = document.getElementById('user-list');
    try {
        const response = await axios.get('http://localhost:8000/users', {
            headers: { Authorization: `Bearer ${token}` }
        });

        const users = response.data;

        if (users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center">ไม่พบผู้ใช้</td></tr>';
            return;
        }

        tbody.innerHTML = users.map(u => `
            <tr>
                <td>${u.username}</td>
                <td>${u.full_name}</td>
                <td>${u.role}</td>
                <td>${u.department_name}</td>
                <td>${formatDate(u.created_at)}</td>
                <td>
                    ${u.id !== user.id ? `
                        <button onclick="deleteUser(${u.id})" class="button button-sm button-danger">ลบ</button>
                    ` : '<span style="color:#888">— ตัวเอง</span>'}
                </td>
            </tr>
        `).join('');

    } catch (error) {
        if (error.response && error.response.status === 401) {
            localStorage.clear();
            window.location.href = 'login.html';
        }
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">เกิดข้อผิดพลาด</td></tr>';
    }
};

// สร้าง user ใหม่
const createUser = async () => {
    const username = document.querySelector('input[name=username]').value;
    const password = document.querySelector('input[name=password]').value;
    const full_name = document.querySelector('input[name=full_name]').value;
    const role = document.querySelector('select[name=role]').value;
    const department_id = document.querySelector('select[name=department_id]').value;
    const messageDOM = document.getElementById('message');

    try {
        if (!username || !password || !full_name || !role || !department_id) {
            throw { message: 'กรุณากรอกข้อมูลให้ครบถ้วน' };
        }

        await axios.post('http://localhost:8000/users',
            { username, password, full_name, role, department_id },
            { headers: { Authorization: `Bearer ${token}` } }
        );

        messageDOM.innerText = 'เพิ่มผู้ใช้สำเร็จ';
        messageDOM.className = 'message success';

        // เคลียร์ฟอร์ม
        document.querySelector('input[name=username]').value = '';
        document.querySelector('input[name=password]').value = '';
        document.querySelector('input[name=full_name]').value = '';
        document.querySelector('select[name=role]').value = '';
        document.querySelector('select[name=department_id]').value = '';

        // reload ตาราง
        loadUsers();

    } catch (error) {
        const msg = error.response ? error.response.data.message : error.message;
        messageDOM.innerText = msg;
        messageDOM.className = 'message danger';
    }
};

// ลบ user
const deleteUser = async (id) => {
    if (!confirm('ยืนยันการลบผู้ใช้นี้?')) return;

    try {
        await axios.delete(`http://localhost:8000/users/${id}`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        loadUsers();

    } catch (error) {
        const msg = error.response ? error.response.data.message : error.message;
        alert(msg);
    }
};

loadDepartments();
loadUsers();