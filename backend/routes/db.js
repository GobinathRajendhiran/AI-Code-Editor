var express = require('express');
var router = express.Router();
var dbController = require('../controller/db.controller');

// GET METHODS
router.get('/getToken', dbController.getToken);

// POST METHODS
router.post('/createNewUser', dbController.createNewUser);

module.exports = router;