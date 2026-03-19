const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user'));

// guard — ถ้าไม่มี token ให้กลับไป login
if (!token || !user) {
    window.location.href = 'login.html';
}

document.getElementById('user-info').innerText = `${user.full_name} (${user.role})`;

// ดึง parcel id จาก URL เช่น track.html?id=1
const params = new URLSearchParams(window.location.search);
const parcelId = params.get('id');

if (!parcelId) {
    window.location.href = 'dashboard.html';
}

// แปลงสถานะเป็นภาษาไทย
const statusText = (status) => {
    const map = {
        pending: 'รอดำเนินการ',
        in_transit: 'กำลังจัดส่ง',
        delivered: 'ส่งแล้ว'
    };
    return map[status] || status;
};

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

// โหลดข้อมูลพัสดุและ log
const loadParcel = async () => {
    try {
        const response = await axios.get(`http://localhost:8000/parcels/${parcelId}`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        const parcel = response.data;

        // render ข้อมูลพัสดุ
        document.getElementById('parcel-detail').innerHTML = `
            <div class="card">
                <div class="card-row">
                    <span class="card-label">Tracking Number</span>
                    <span class="card-value">${parcel.tracking_number}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">รายละเอียด</span>
                    <span class="card-value">${parcel.description || '-'}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">ผู้ส่ง</span>
                    <span class="card-value">${parcel.sender_name}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">ผู้รับ</span>
                    <span class="card-value">${parcel.receiver_name}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">สถานะ</span>
                    <span class="card-value">${statusBadge(parcel.status)}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">วันที่สร้าง</span>
                    <span class="card-value">${formatDate(parcel.created_at)}</span>
                </div>
            </div>
        `;

        // render log ประวัติ
        document.getElementById('parcel-logs').innerHTML = parcel.logs.map(log => `
            <div class="log-item">
                <div class="log-status">${statusBadge(log.status)}</div>
                <div class="log-detail">
                    <div>${log.note || '-'}</div>
                    <small>โดย ${log.changed_by_name} • ${formatDate(log.changed_at)}</small>
                </div>
            </div>
        `).join('');

        // render ปุ่มเปลี่ยนสถานะตาม role และสถานะปัจจุบัน
        renderActionArea(parcel.status);

        // generate QR Code จาก tracking number
        new QRCode(document.getElementById('qrcode'), {
            text: parcel.tracking_number,
            width: 150,
            height: 150
        });

    } catch (error) {
        if (error.response && error.response.status === 401) {
            localStorage.clear();
            window.location.href = 'login.html';
        }
        console.error('โหลดข้อมูลไม่สำเร็จ', error);
    }
};

// render ปุ่ม action ตาม role และสถานะ
const renderActionArea = (currentStatus) => {
    const area = document.getElementById('action-area');

    // sender กดส่งออกได้เมื่อสถานะเป็น pending
    if (user.role === 'sender' && currentStatus === 'pending') {
        area.innerHTML = `
            <div class="form-input">
                <div class="header-form">หมายเหตุ</div>
                <input class="form" type="text" id="note" placeholder="หมายเหตุ (ถ้ามี)">
            </div>
            <button onclick="updateStatus()" class="button">📤 ส่งพัสดุออก</button>
        `;
    }
    // receiver กดยืนยันรับได้เมื่อสถานะเป็น in_transit
    else if (user.role === 'receiver' && currentStatus === 'in_transit') {
        area.innerHTML = `
            <div class="form-input">
                <div class="header-form">หมายเหตุ</div>
                <input class="form" type="text" id="note" placeholder="หมายเหตุ (ถ้ามี)">
            </div>
            <button onclick="updateStatus()" class="button button-success">✅ ยืนยันรับพัสดุ</button>
        `;
    }
    // ส่งแล้ว ไม่มีปุ่มอะไรแล้ว
    else if (currentStatus === 'delivered') {
        area.innerHTML = `<p class="text-center">✅ พัสดุถูกรับเรียบร้อยแล้ว</p>`;
    }
};

// อัปเดตสถานะพัสดุ
const updateStatus = async () => {
    const note = document.getElementById('note').value;

    try {
        await axios.patch(
            `http://localhost:8000/parcels/${parcelId}/status`,
            { note },
            { headers: { Authorization: `Bearer ${token}` } }
        );

        // reload หน้าเพื่อดูสถานะใหม่
        loadParcel();

    } catch (error) {
        const msg = error.response ? error.response.data.message : error.message;
        alert(msg);
    }
};

loadParcel();