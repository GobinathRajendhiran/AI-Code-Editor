const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: {type: String, required: true}
});

const question = new mongoose.Schema({
    title: { type: String, required: true },
    topic: { type: String, required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
    brief: { type: String, required: true },
    description: { type: String, required: true },
    sampleInput: { type: String, required: true },
    sampleOutput: { type: String, required: true },
    explanation: { type: String, required: true },
    language: { type: String, enum: ['JavaScript', 'TypeScript', 'Python'], required: true },
    starterCode: { type: String, required: true },
    expectedApproach: { type: String, required: true },
    constraints: { type: String, required: true },
    commonMistakes: { type: String, required: true },
    tags: { type: [String], required: true },
    score: { type: Number, required: true },
    status: { type: String, enum: ['Draft', 'Published', 'Archived'], required: true },
    showInProblemSelector: { type: Boolean, required: true },
    allowAiExplanation: { type: Boolean, required: true },
    allowSavedAttempts: { type: Boolean, required: true }
}, { timestamps: true });

const User = mongoose.models.userDetails || mongoose.model('userDetails', userSchema);
const Question = mongoose.models.questions || mongoose.model('questions', question);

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
    let cred = JSON.parse(req.query.cred);
    let dbUserData = await User.findOne({email : (cred.email.trim().toLowerCase())})
    if(!dbUserData) {
        res.status(404).send('User email not exist');
        return;
    };

    let pass = await bcrypt.compare(cred.password , dbUserData.password);
    if(pass) {
        const refreshToken = generateRefreshToken(dbUserData.email, dbUserData._id, dbUserData.role);
        const accessToken = generateAccessToken(dbUserData.email, dbUserData._id, dbUserData.role);

        res.cookie('accessToken', accessToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
            maxAge: process.env.ACCESS_EXPIRES_COOKIE
        })
        
        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
            path: '',
            maxAge: process.env.REFRESH_EXPIRES_COOKIE
        })

        res.status(200).send({
            message: 'login successful',
            accessToken: accessToken,
            refreshToken: refreshToken,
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


async function createNewQuestion(req, res) {
    try {
        let question = req.body;
        let dbQuestion = new Question(question)
    
        await dbQuestion.save();
        return res.status(201).send('question created');
    } catch {
        res.status(400).send('unable to create question in the DB');
    }
}

async function getAllQuestionsFromDB(req, res) {
    try {
        const questions = await Question.find({});
        return res.status(200).send(questions);
    } catch (err) {
        return res.status(500).send({ message: 'Unable to retrieve questions from the database' });
    }
}

module.exports = {
    createNewUser, getToken, createNewQuestion, getAllQuestionsFromDB
}