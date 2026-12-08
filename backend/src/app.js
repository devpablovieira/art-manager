
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const routes = require('./routes');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());


app.use(express.static(path.join(__dirname, '../../frontend')));

app.use('/api', routes);

module.exports = app;