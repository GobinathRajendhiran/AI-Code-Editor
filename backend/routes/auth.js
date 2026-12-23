var express = require('express');
var router = express.Router();
const authController = require('../controller/auth.controller');

// GET METHODS
router.get('/getToken', authController.getToken);
router.post('/createNewUser', authController.createNewUser);
router.get('/refresh', authController.generateNewAccessToken)

module.exports = router;