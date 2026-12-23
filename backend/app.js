var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var cors = require('cors');
var dotenv = require('dotenv');
const OpenAI = require('openai');
var db = require('mongoose');
var { authenticateRequest } = require('./middleware/auth.middleware');


var indexRouter = require('./routes/index');
var usersRouter = require('./routes/editor');
var dbRouter = require('./routes/db');
var authRouter = require('./routes/auth');

var app = express();
dotenv.config({ path: path.resolve(__dirname, '.env') });

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'jade');

app.use(logger('dev'));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

const dbURI = 'mongodb://localhost:27017/code_analyzer';

db.connect(dbURI).then(() => {
  console.log('db connected');
}).catch((error) => {
  console.error('MongoDB connection failed:', error);
})

app.use('/', indexRouter);
app.use('/auth', authRouter)
app.use('/editor', authenticateRequest, usersRouter);
app.use('/db', authenticateRequest, dbRouter);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
