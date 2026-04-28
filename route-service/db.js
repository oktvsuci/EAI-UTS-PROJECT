const mysql = require('mysql2');

const pool = mysql.createPool({
  host:     'localhost',
  user:     'root',
  password: '',      // isi password MySQL kamu kalau ada
  database: 'routedb'
});

module.exports = pool.promise();