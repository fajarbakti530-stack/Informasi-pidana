require('dotenv').config();
const express = require('express');
const path = require('node:path');
const { app, initializeDatabase } = require('./server.js');

app.use(express.static(__dirname, {
  index: 'index.html',
  dotfiles: 'deny',
  setHeaders: (res, file) => {
    if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
  }
}));

const PORT = Number(process.env.PORT || 8000);
const HOST = process.env.HOST || '0.0.0.0';

initializeDatabase()
  .then(() => app.listen(PORT, HOST, () => console.log('INFORMASI PIDANA berjalan di http://' + HOST + ':' + PORT)))
  .catch(error => {
    console.error('Gagal menginisialisasi database Turso:', error);
    process.exitCode = 1;
  });
