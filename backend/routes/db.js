var express = require('express');
var router = express.Router();
var dbController = require('../controller/db.controller');

// GET METHODS
router.get('/getAllQuestion', dbController.getAllQuestionsFromDB);

// POST METHODS
router.post('/createQuestion', dbController.createNewQuestion);

module.exports = router;