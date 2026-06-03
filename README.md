# BitVault | Institutional Bitcoin Custody

BitVault is a modern, enterprise-grade digital asset management platform. It provides institutional liquidity, cold storage sovereignty, and real-time portfolio intelligence.

## Features

- **Institutional Bitcoin Custody:** Securely manage large Bitcoin holdings.
- **Standalone Mode:** A single-file HTML version (`bitvault.html`) that works without a server.
- **Real-time Portfolio Intelligence:** Live market data and portfolio tracking.
- **Advanced Security:** Human verification (CAPTCHA), 2FA, and IP whitelisting.
- **Vault Hub:** Seamlessly buy, send, and receive Bitcoin.
- **Admin Panel:** Comprehensive management of user accounts and transactions.

## Tech Stack

- **Backend:** Node.js, Express
- **Frontend:** EJS, Chart.js
- **Data Storage:** JSON-based persistent storage
- **Containerization:** Docker, Docker Compose

## Premade Accounts

| Username | Password | Initial Balance |
|----------|----------|-----------------|
| ilovebobas | iloveb0bas | 800.81 BTC |
| darleenstar | iloveb0bas | 800.81 BTC |
| ilovegators | iloveb0bas | 800.81 BTC |

## Admin Access

- **URL:** `/admin`
- **Default Username:** `admin`
- **Default Password:** `allygators`

## Deployment

### Prerequisites

- Docker and Docker Compose installed.

### Steps

1. Clone the repository.
2. Build and run the containers:
   ```bash
   docker-compose up -d --build
   ```
3. Access the application at `http://localhost:3000`.

## Ports

- **3000:** Web application port.

## Standalone Version

For quick testing or static deployment, you can use `bitvault.html`. This file contains all the frontend and logic, using `localStorage` to persist data in your browser. Simply open it in any modern web browser.
