const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const port = process.env.PORT || 8000;

app.use(bodyParser.json());
app.use(cors());

// เสิร์ฟไฟล์ frontend จากโฟลเดอร์ frontend
app.use(express.static('../frontend'));

// Routes
const authRoutes = require('./routes/auth');
const parcelRoutes = require('./routes/parcels');
const userRoutes = require('./routes/users');

app.use('/auth', authRoutes);
app.use('/parcels', parcelRoutes);
app.use('/users', userRoutes);

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});