const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: {type: String, required: true}
});

const User = mongoose.models.userDetails || mongoose.model('userDetails', userSchema);

const createNewUser = async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        if (!name || !email || !password) {
            return res.status(400).send({ message: 'Name, email, and password are required' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({ email: normalizedEmail });

        if (existingUser) {
            return res.status(409).send({ message: 'User already exists' });
        }
        
        const salt_rounds = 10;
        const user = new User({
            name: name.trim(),
            email: normalizedEmail,
            password: await bcrypt.hash(password, salt_rounds),
            role : 'user'
        });

        const newUser = await user.save();

        return res.status(201).send(newUser);
    } catch (err) {
        if (err && err.code === 11000) {
            return res.status(409).send({ message: 'User already exists' });
        }

        return res.status(400).send({ message: err.message });
    }
}

const getToken = async(req, res) => {
    console.log('QUERY : ', req.query);
    let cred = JSON.parse(req.query.cred);
    let dbUserData = await User.findOne({email : (cred.email.trim().toLowerCase())})
    if(!dbUserData) {
        res.send('User email not exist');
    };

    let pass = await bcrypt.compare(cred.password , dbUserData.password);
    if(pass) {
        const refreshToken = generateRefreshToken(dbUserData.email, dbUserData._id, dbUserData.role);
        const accessToken = generateAccessToken(dbUserData.email, dbUserData._id, dbUserData.role);

        res.status(200).send({
            refreshToken: refreshToken,
            accessToken: accessToken,
            message: 'login successful',
            user : {
                userId: dbUserData._id,
                email: dbUserData.email
            }
        })
    } else {
        res.send('Invalid credentials');
    }
}

function generateRefreshToken(email, userId, role) {
    const secret = process.env.JWT_SECRET;
    const expireTime = process.env.REFRESH_EXPIRES;

    return jwt.sign({email, userId, role}, secret, {expiresIn: expireTime});
}

function generateAccessToken(email, userId, role) {
    const secret = process.env.JWT_SECRET;
    const expireTime = process.env.ACCESS_EXPIRE;

    return jwt.sign({email, userId, role}, secret, {expiresIn: expireTime});
}

module.exports = {
    createNewUser, getToken
}