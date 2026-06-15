const express = require('express');
const bodyParser = require('body-parser');
const cookieSession = require('cookie-session');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

// Ensure data.json exists
if (!fs.existsSync(DATA_FILE)) {
  const initialData = {
    "admin": {
      "username": "admin",
      "password": "allygators"
    },
    "users": [
      {
        "username": "ilovebobas",
        "password": "iloveb0bas",
        "btc_balance": 800.81,
        "transactions": [
          { "id": "tx1", "type": "buy", "label": "Initial Deposit", "date": "May 10, 2024", "amount": "800.81000 BTC", "usd": "$51,477,000.00" }
        ]
      },
      {
        "username": "darleenstar",
        "password": "iloveb0bas",
        "btc_balance": 800.81,
        "transactions": [
          { "id": "tx2", "type": "buy", "label": "Initial Deposit", "date": "May 10, 2024", "amount": "800.81000 BTC", "usd": "$51,477,000.00" }
        ]
      },
      {
        "username": "ilovegators",
        "password": "iloveb0bas",
        "btc_balance": 800.81,
        "transactions": [
          { "id": "tx3", "type": "buy", "label": "Initial Deposit", "date": "May 10, 2024", "amount": "800.81000 BTC", "usd": "$51,477,000.00" }
        ]
      }
    ]
  };
  fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
}

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieSession({
  name: 'session',
  keys: [process.env.SESSION_SECRET || 'fallback-secret-for-dev-only'],
  maxAge: 24 * 60 * 60 * 1000 // 24 hours
}));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Helper to read/write data
const getData = () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const saveData = (data) => fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

// Auth Middleware
const requireUser = (req, res, next) => {
  if (req.session.user) return next();
  res.status(401).json({ error: 'Unauthorized' });
};

const requireAdmin = (req, res, next) => {
  if (req.session.isAdmin) return next();
  res.status(401).json({ error: 'Unauthorized' });
};

// Routes
app.get('/', (req, res) => {
  res.render('index');
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const data = getData();
  const user = data.users.find(u => u.username === username && u.password === password);

  if (user) {
    req.session.user = { username: user.username };
    res.json({ success: true, user: { username: user.username } });
  } else {
    res.status(401).json({ success: false, error: 'Invalid credentials' });
  }
});

app.post('/api/logout', (req, res) => {
  req.session = null;
  res.json({ success: true });
});

app.get('/api/me', (req, res) => {
  if (!req.session.user) return res.json({ loggedIn: false });
  const data = getData();
  const user = data.users.find(u => u.username === req.session.user.username);
  if (!user) return res.json({ loggedIn: false });
  res.json({ loggedIn: true, user: { username: user.username, btc_balance: user.btc_balance, transactions: user.transactions } });
});

// Admin Auth
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  const data = getData();
  if (data.admin.username === username && data.admin.password === password) {
    req.session.isAdmin = true;
    res.json({ success: true });
  } else {
    res.status(401).json({ success: false, error: 'Invalid admin credentials' });
  }
});

app.post('/api/admin/logout', (req, res) => {
  req.session.isAdmin = false;
  res.json({ success: true });
});

// User Transaction Routes
app.post('/api/buy', requireUser, (req, res) => {
  const { amount_usd } = req.body;
  if (!amount_usd || amount_usd <= 0) return res.status(400).json({ error: 'Invalid amount' });

  const data = getData();
  const user = data.users.find(u => u.username === req.session.user.username);

  // Mock BTC price
  const BTC_PRICE = 64000;
  const btc_amount = amount_usd / BTC_PRICE;

  user.btc_balance += btc_amount;
  user.transactions.unshift({
    id: 'tx' + Date.now(),
    type: 'buy',
    label: 'Bitcoin Purchase',
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    amount: '+' + btc_amount.toFixed(8) + ' BTC',
    usd: '+$' + parseFloat(amount_usd).toLocaleString()
  });

  saveData(data);
  res.json({ success: true, balance: user.btc_balance });
});

app.post('/api/send', requireUser, (req, res) => {
  const { address, amount_btc } = req.body;
  if (!address || !amount_btc || amount_btc <= 0) return res.status(400).json({ error: 'Invalid parameters' });

  const data = getData();
  const user = data.users.find(u => u.username === req.session.user.username);

  if (user.btc_balance < amount_btc) return res.status(400).json({ error: 'Insufficient balance' });

  user.btc_balance -= amount_btc;
  user.transactions.unshift({
    id: 'tx' + Date.now(),
    type: 'sell',
    label: 'Sent Bitcoin',
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    amount: '-' + parseFloat(amount_btc).toFixed(8) + ' BTC',
    usd: '-$' + (amount_btc * 64000).toLocaleString() // Mock USD value
  });

  saveData(data);
  res.json({ success: true, balance: user.btc_balance });
});

app.post('/api/receive', requireUser, (req, res) => {
  // For simplicity, receiving just adds some BTC (simulating a deposit)
  const { amount_btc } = req.body;
  if (!amount_btc || amount_btc <= 0) return res.status(400).json({ error: 'Invalid amount' });

  const data = getData();
  const user = data.users.find(u => u.username === req.session.user.username);

  user.btc_balance += parseFloat(amount_btc);
  user.transactions.unshift({
    id: 'tx' + Date.now(),
    type: 'buy',
    label: 'Received Bitcoin',
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    amount: '+' + parseFloat(amount_btc).toFixed(8) + ' BTC',
    usd: '+$' + (amount_btc * 64000).toLocaleString()
  });

  saveData(data);
  res.json({ success: true, balance: user.btc_balance });
});

// Admin Management Routes
app.get('/api/admin/users', requireAdmin, (req, res) => {
  const data = getData();
  res.json({ users: data.users });
});

app.post('/api/admin/change-login', requireAdmin, (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Missing fields' });

  const data = getData();
  data.admin.username = username;
  data.admin.password = password;
  saveData(data);
  res.json({ success: true });
});

app.post('/api/admin/update-user', requireAdmin, (req, res) => {
  const { oldUsername, username, password } = req.body;
  const data = getData();
  const user = data.users.find(u => u.username === oldUsername);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (username) user.username = username;
  if (password) user.password = password;

  saveData(data);
  res.json({ success: true });
});

app.post('/api/admin/add-transaction', requireAdmin, (req, res) => {
  const { username, type, label, amount_btc, usd_value } = req.body;
  const data = getData();
  const user = data.users.find(u => u.username === username);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const btcVal = parseFloat(amount_btc);
  user.btc_balance += (type === 'buy' ? btcVal : -btcVal);
  user.transactions.unshift({
    id: 'tx' + Date.now(),
    type,
    label,
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    amount: (type === 'buy' ? '+' : '-') + btcVal.toFixed(8) + ' BTC',
    usd: (type === 'buy' ? '+$' : '-$') + parseFloat(usd_value).toLocaleString()
  });

  saveData(data);
  res.json({ success: true });
});

app.post('/api/admin/delete-transaction', requireAdmin, (req, res) => {
  const { username, transactionId } = req.body;
  const data = getData();
  const user = data.users.find(u => u.username === username);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const txIndex = user.transactions.findIndex(t => t.id === transactionId);
  if (txIndex === -1) return res.status(404).json({ error: 'Transaction not found' });

  const tx = user.transactions[txIndex];
  const btcAmount = parseFloat(tx.amount.replace(/[^-0.9.]/g, ''));
  user.btc_balance -= btcAmount;
  user.transactions.splice(txIndex, 1);

  saveData(data);
  res.json({ success: true });
});

app.get('/admin', (req, res) => {
  if (!req.session.isAdmin) return res.redirect('/');
  res.render('admin');
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
