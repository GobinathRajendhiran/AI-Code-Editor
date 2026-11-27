const db = require('mongoose');

const User = db.model('userDetails', new db.schema({name: String, email : String}))

const createUser = async () => {
    const user = new User({name : 'Gobinath', email : 'gobinathrajendran@gmail.com'})

    try {
        let newUser = await user.save();
        res.send(newUser);
    } catch(err) {
        res.status(400).send({error : err.message})
    }
}

module.exports = {
    createUser
}