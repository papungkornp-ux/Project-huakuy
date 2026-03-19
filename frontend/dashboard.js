const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user'));

// guard — ถ้าไม่มี token ให้กลับไป login
if (!token || !user) {
    window.location.href = 'login.html';
}

// แสดงชื่อและ role ของ user ที่ login อยู่
document.getElementById('user-info').innerText = `${user.full_name} (${user.role})`;

// แสดงปุ่มตาม role
if (user.role === 'sender') {
    document.getElementById('sender-actions').style.display = 'block';
}
if (user.role === 'admin') {
    document.getElementById('admin-actions').style.display = 'block';
}

// แปลงสถานะเป็น badge สี
const statusBadge = (status) => {
    const map = {
        pending: '<span class="badge badge-pending">รอดำเนินการ</span>',
        in_transit: '<span class="badge badge-transit">กำลังจัดส่ง</span>',
        delivered: '<span class="badge badge-delivered">ส่งแล้ว</span>'
    };
    return map[status] || status;
};

const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString('th-TH');
};

// โหลดรายการพัสดุจาก API
const loadParcels = async () => {
    const search = document.getElementById('search').value;
    const tbody = document.getElementById('parcel-list');

    try {
        const response = await axios.get(`http://localhost:8000/parcels?search=${search}`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        const parcels = response.data;

        if (parcels.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center">ไม่พบรายการพัสดุ</td></tr>';
            return;
        }

        tbody.innerHTML = parcels.map(p => `
            <tr>
                <td>${p.tracking_number}</td>
                <td>${p.description || '-'}</td>
                <td>${p.sender_name}<br><small>${p.sender_dept}</small></td>
                <td>${p.receiver_name}<br><small>${p.receiver_dept}</small></td>
                <td>${statusBadge(p.status)}</td>
                <td>${formatDate(p.created_at)}</td>
                <td>
                    <button onclick="window.location.href='track.html?id=${p.id}'"
                        class="button button-sm">ดูรายละเอียด</button>
                </td>
            </tr>
        `).join('');

    } catch (error) {
        if (error.response && error.response.status === 401) {
            localStorage.clear();
            window.location.href = 'login.html';
        }
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">เกิดข้อผิดพลาด</td></tr>';
    }
};

const logout = () => {
    localStorage.clear();
    window.location.href = 'login.html';
};

loadParcels();