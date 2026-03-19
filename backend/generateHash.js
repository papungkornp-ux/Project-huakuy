const bcrypt = require('bcryptjs');

const hash = async () => {
    const password = '1234';
    const hashed = await bcrypt.hash(password, 10);
    console.log(hashed);
};

hash();