const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user'));

// guard — ถ้าไม่มี token หรือไม่ใช่ sender ให้กลับไป dashboard
if (!token || !user) {
    window.location.href = 'login.html';
}
if (user.role !== 'sender') {
    window.location.href = 'dashboard.html';
}

document.getElementById('user-info').innerText = `${user.full_name} (${user.role})`;

// โหลดรายชื่อ receiver มาใส่ใน dropdown
const loadReceivers = async () => {
    try {
        const response = await axios.get('http://localhost:8000/parcels/receivers', {
            headers: { Authorization: `Bearer ${token}` }
        });

        const select = document.querySelector('select[name=receiver_id]');
        response.data.forEach(r => {
            const option = document.createElement('option');
            option.value = r.id;
            option.innerText = `${r.full_name} (${r.department_name})`;
            select.appendChild(option);
        });

    } catch (error) {
        console.error('โหลดผู้รับไม่สำเร็จ', error);
    }
};

const createParcel = async () => {
    const receiver_id = document.querySelector('select[name=receiver_id]').value;
    const description = document.querySelector('textarea[name=description]').value;
    const messageDOM = document.getElementById('message');

    try {
        // validate ฝั่ง frontend
        if (!receiver_id) {
            throw { message: 'กรุณาเลือกผู้รับ' };
        }

        const response = await axios.post('http://localhost:8000/parcels', 
            { receiver_id, description },
            { headers: { Authorization: `Bearer ${token}` } }
        );

        messageDOM.innerText = `สร้างสำเร็จ! Tracking Number: ${response.data.tracking_number}`;
        messageDOM.className = 'message success';

        // รอ 2 วินาทีแล้วกลับ dashboard
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 2000);

    } catch (error) {
        const msg = error.response ? error.response.data.message : error.message;
        messageDOM.innerText = msg;
        messageDOM.className = 'message danger';
    }
};

loadReceivers();
