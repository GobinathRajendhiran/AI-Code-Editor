var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var cors = require('cors');
var dotenv = require('dotenv');
const OpenAI = require('openai');
var db = require('mongoose');


var indexRouter = require('./routes/index');
var usersRouter = require('./routes/editor');
var dbRouter = require('./routes/db');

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

const dbURI = 'mongodb://localhost:27017/user';

db.connect(dbURI, {useNewUrlParser: true, useUnifiedTopology: true}).then(() => {
  console.log('db connected');
}).catch(() => {
  console.log('error in db connection');
})

app.use('/', indexRouter);
app.use('/editor', usersRouter);
app.use('./db', dbRouter);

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
