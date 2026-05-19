const express = require("express");
const bodyParser = require("body-parser");
const session = require("express-session");
const mysql = require("mysql2");

const app = express();

app.use(bodyParser.urlencoded({ extended: true }));

app.use(
  session({
    secret: "secret123",
    resave: false,
    saveUninitialized: true,
  }),
);

app.set("view engine", "ejs");

// ======================
// DATABASE
// ======================

const db = mysql.createPool({
  host: "db",
  user: "root",
  password: "root",
  database: "login_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

function connectDatabase() {
  db.getConnection((err, connection) => {
    if (err) {
      console.log("MySQL belum siap, retry 5 detik...");
      console.log(err.message);

      setTimeout(connectDatabase, 5000);
    } else {
      console.log("MySQL Connected");

      connection.release();

      db.query(`
        CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          username VARCHAR(100),
          password VARCHAR(100)
        )
      `);
    }
  });
}

connectDatabase();

// ======================
// ROUTES
// ======================

app.get("/", (req, res) => {
  res.redirect("/login");
});

// REGISTER

app.get("/register", (req, res) => {
  res.render("register");
});

app.post("/register", (req, res) => {
  const { username, password, confirm_password } = req.body;

  if (password !== confirm_password) {
    return res.send("Password tidak sama");
  }

  db.query(
    "INSERT INTO users (username, password) VALUES (?, ?)",
    [username, password],
    (err) => {
      if (err) {
        console.log(err);
        return res.send("Register gagal");
      }

      res.redirect("/login");
    },
  );
});

// LOGIN

app.get("/login", (req, res) => {
  res.render("login");
});

app.post("/login", (req, res) => {
  const { username, password } = req.body;

  db.query(
    "SELECT * FROM users WHERE username=? AND password=?",
    [username, password],
    (err, results) => {
      if (err) {
        console.log(err);
        return res.send("Database error");
      }

      if (results && results.length > 0) {
        req.session.user = username;

        res.redirect("/dashboard");
      } else {
        res.send("Login gagal");
      }
    },
  );
});

// DASHBOARD

app.get("/dashboard", (req, res) => {
  if (!req.session.user) {
    return res.redirect("/login");
  }

  res.render("dashboard", {
    username: req.session.user,
  });
});

// LOGOUT

app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login");
});

// ======================
// SERVER
// ======================

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
