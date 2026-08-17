# 🌌 NeonLedger - Cyberpunk Crypto Logger & Web3 Telemetry

Welcome to **NeonLedger**, a premium, cyberpunk-themed Web3 decentralized application (DApp) that logs on-chain trade records and NFT acquisitions in real-time, visualizing telemetry analytics directly from a local Ethereum blockchain.

*This project represents a collaboration between creative human vision (defining the concept, layout, UX flow, and architecture) and agentic AI (writing, debugging, and polishing the code).*

---

## ⚡ Features

- **🌐 Live Web3 Integration**: Seamless connection with MetaMask.
- **🛡️ Auto-Network Switching**: Automatically detects and requests MetaMask to add/switch to your local Hardhat node (`http://127.0.0.1:8545`, Chain ID `31337`) with a custom fallback warning banner.
- **📊 Real-time Telemetry Dashboards**: 
  - **Cumulative PNL**: Dynamic line chart showing historical performance of trade records.
  - **Account Balance Telemetry**: Live tracker showing total USD account balance over time (consolidated trades & NFTs).
- **💾 Dual-Sync Storage**:
  - **Trade Sync**: Record asset symbol, balance, type (BUY/SELL), and PNL directly on-chain.
  - **NFT Vault**: Record NFT acquisitions, total balance, name, and purchase values.
- **🎨 Premium Cyberpunk UI**: Built with neon aesthetics, futuristic grid effects, glitch animations, and fully responsive layouts.

---

## 🛠️ Built With

- **Smart Contracts**: Solidity `^0.8.24` (includes safe variable handling, data structures, and event emitting).
- **Blockchain Framework**: Hardhat (local node, script-based deployments, and console compilation).
- **Web3 Library**: Ethers.js `v6` (fully reactive event listeners for account/chain switching).
- **Charts Engine**: Chart.js.
- **Frontend**: Custom HTML5 & Vanilla CSS3 (no external layout dependencies).

---

## 🚀 Getting Started (Run it Locally)

Follow these steps to spin up the local blockchain and run the project on your host PC:

### Prerequisites
- [Node.js](https://nodejs.org/) installed (v18.x or above recommended).
- [MetaMask](https://metamask.io/) browser extension installed.

---

### Step 1: Clone & Install Dependencies
1. Extract or clone this repository to your local PC.
2. Open your terminal inside the project directory and run:
   ```bash
   npm install
   ```

### Step 2: Start the Local Blockchain Node
Run a local Ethereum node on your machine using Hardhat:
```bash
npx hardhat node
```
*Leave this terminal window open. It will list 20 default test accounts with their private keys.*

### Step 3: Deploy the Smart Contract
Open a **new terminal window** in the same directory and deploy the smart contract:
```bash
npx hardhat run scripts/deploy.js --network localhost
```
*Note: This script automatically deploys the contract and updates the contract address inside your `frontend/app.js` file.*

### Step 4: Run the Web App
1. Open the file `frontend/index.html` in your browser. (For the best experience, serve it using a local server like **VS Code Live Server** or Python's `python -m http.server 8000`).
2. Click **CONNECT_WALLET** at the top right of the page.

---

## 🦊 MetaMask Configuration

To interact with the local blockchain on your PC, you must connect MetaMask to your Hardhat Node:

1. Click on the network selection dropdown in MetaMask and choose **Add Network** -> **Add a network manually**.
2. Enter the following details:
   - **Network Name**: Hardhat Localhost
   - **RPC URL**: `http://127.0.0.1:8545`
   - **Chain ID**: `31337`
   - **Currency Symbol**: `ETH`
3. Save and switch to this network.
4. Import one of the default test accounts from the terminal in Step 2:
   - Copy one of the Private Keys (e.g., Account `#0` or `#1`).
   - In MetaMask, click **Import Account** and paste the private key. You will see a balance of `10000 ETH` (test tokens).

---

## 🛠️ Troubleshooting

### 1. Ethers decoding error / "could not decode result data (value='0x')"
- **Cause**: This happens if MetaMask is connected to the wrong network, or your local node was restarted but the contract hasn't been re-deployed.
- **Fix**: Make sure you deployed the contract (`npx hardhat run scripts/deploy.js --network localhost`) and your MetaMask is actively switched to `Hardhat Localhost`.

### 2. Transaction Rejected / "Nonce too high"
- **Cause**: When you restart the Hardhat node, it starts back at block `0`, but MetaMask caches the transaction count (nonce) from the previous run.
- **Fix**: 
  1. Open MetaMask -> click on the network icon -> **Settings** -> **Advanced**.
  2. Click **Clear activity tab data** (or **Reset Account** in older versions).
  3. This resets the cached nonce and allows transactions to complete successfully.
