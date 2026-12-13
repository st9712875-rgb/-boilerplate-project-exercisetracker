const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const app = express();

app.use(cors({ optionsSuccessStatus: 200 }));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static('public'));

const users = new Map(); // _id -> { _id, username, exercises: [] }

app.get('/', function (req, res) {
  res.sendFile(__dirname + '/views/index.html');
});

// 1. Создать пользователя
app.post('/api/users', function (req, res) {
  const username = req.body.username;
  if (!username) {
    return res.status(400).json({ error: 'username is required' });
  }

  const _id = crypto.randomBytes(12).toString('hex');
  const user = { _id, username: String(username), exercises: [] };
  users.set(_id, user);

  return res.json({ username: user.username, _id: user._id });
});

// 2. Список всех пользователей
app.get('/api/users', function (req, res) {
  const list = Array.from(users.values()).map((u) => ({
    username: u.username,
    _id: u._id
  }));
  return res.json(list);
});

// 3. Добавить упражнение
app.post('/api/users/:_id/exercises', function (req, res) {
  const user = users.get(req.params._id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const description = req.body.description;
  const duration = Number(req.body.duration);

  if (!description || Number.isNaN(duration)) {
    return res.status(400).json({ error: 'Invalid description or duration' });
  }

  let dateObj = req.body.date ? new Date(req.body.date) : new Date();
  if (Number.isNaN(dateObj.getTime())) {
    dateObj = new Date();
  }

  const exercise = {
    description: String(description),
    duration,
    date: dateObj.toDateString(),
    _timestamp: dateObj.getTime()
  };

  user.exercises.push(exercise);

  return res.json({
    username: user.username,
    description: exercise.description,
    duration: exercise.duration,
    date: exercise.date,
    _id: user._id
  });
});

// 4. Получить журнал упражнений (с фильтрами from, to, limit)
app.get('/api/users/:_id/logs', function (req, res) {
  const user = users.get(req.params._id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  let filtered = [...user.exercises];

  if (req.query.from) {
    const fromDate = new Date(req.query.from);
    if (!Number.isNaN(fromDate.getTime())) {
      const fromTime = fromDate.getTime();
      filtered = filtered.filter((ex) => ex._timestamp >= fromTime);
    }
  }

  if (req.query.to) {
    const toDate = new Date(req.query.to);
    if (!Number.isNaN(toDate.getTime())) {
      const toTime = toDate.getTime();
      filtered = filtered.filter((ex) => ex._timestamp <= toTime);
    }
  }

  if (req.query.limit) {
    const limitNum = Number(req.query.limit);
    if (!Number.isNaN(limitNum) && limitNum >= 0) {
      filtered = filtered.slice(0, limitNum);
    }
  }

  const log = filtered.map((ex) => ({
    description: ex.description,
    duration: ex.duration,
    date: ex.date
  }));

  return res.json({
    username: user.username,
    count: log.length,
    _id: user._id,
    log
  });
});

const listener = app.listen(process.env.PORT || 3000, function () {
  console.log('Your app is listening on port ' + listener.address().port);
});