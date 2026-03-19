// ถ้า login อยู่แล้ว ให้ redirect ไป dashboard เลย
if (localStorage.getItem('token')) {
    window.location.href = 'dashboard.html';
}

const login = async () => {
    const username = document.querySelector('input[name=username]').value;
    const password = document.querySelector('input[name=password]').value;
    const messageDOM = document.getElementById('message');

    try {
        // validate ฝั่ง frontend ก่อน
        if (!username || !password) {
            throw { message: 'กรุณากรอก username และ password' };
        }

        const response = await axios.post('http://localhost:8000/auth/login', {
            username,
            password
        });

        // เก็บ token และข้อมูล user ไว้ใน localStorage
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));

        // redirect ไป dashboard
        window.location.href = 'dashboard.html';

    } catch (error) {
        const msg = error.response ? error.response.data.message : error.message;
        messageDOM.innerText = msg;
        messageDOM.className = 'message danger';
    }
};
