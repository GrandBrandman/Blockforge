const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // Update after deployment
const contractABI = [
    "function addTradeRecord(uint256 _totalBalance, string _tradeType, string _assetName, int256 _pnl) external",
    "function addNFTRecord(uint256 _totalBalance, string _nftName, uint256 _amount) external",
    "function getUserTrades(address user) external view returns (tuple(uint256 totalBalance, string tradeType, string assetName, uint256 tradeTime, int256 pnl)[])",
    "function getUserNFTs(address user) external view returns (tuple(uint256 totalBalance, string nftName, uint256 tradeTime, uint256 amount)[])"
];

let provider, signer, contract, userAddress;
let pnlChartInstance = null;
let balanceChartInstance = null;

// UI Elements
const connectBtn = document.getElementById("connectWalletBtn");
const walletDisplay = document.getElementById("walletAddress");
const tabs = document.querySelectorAll(".tab");
const historyList = document.getElementById("historyList");

// Form Elements
const tradeForm = document.getElementById("tradeForm");
const nftForm = document.getElementById("nftForm");

// Tab Switching
tabs.forEach(tab => {
    tab.addEventListener("click", () => {
        tabs.forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        
        document.querySelectorAll(".cyber-form").forEach(f => f.classList.remove("active-form"));
        document.getElementById(tab.dataset.target).classList.add("active-form");
    });
});

// Network Verification Banner Logic
function showNetworkErrorBanner(message) {
    let banner = document.getElementById("networkWarningBanner");
    if (!banner) {
        banner = document.createElement("div");
        banner.id = "networkWarningBanner";
        banner.style.background = "rgba(255, 0, 234, 0.15)";
        banner.style.border = "2px solid var(--neon-pink, #ff00ea)";
        banner.style.color = "#fff";
        banner.style.padding = "15px";
        banner.style.margin = "20px auto 0 auto";
        banner.style.maxWidth = "1200px";
        banner.style.fontFamily = "'Orbitron', sans-serif";
        banner.style.textAlign = "center";
        banner.style.boxShadow = "0 0 15px rgba(255, 0, 234, 0.3)";
        banner.style.position = "relative";
        banner.style.zIndex = "100";
        banner.style.textShadow = "0 0 5px var(--neon-pink)";
        
        banner.innerHTML = `
            <div style="position:absolute; top:0; left:0; width:10px; height:10px; border-top:2px solid #00f3ff; border-left:2px solid #00f3ff;"></div>
            <div style="position:absolute; bottom:0; right:0; width:10px; height:10px; border-bottom:2px solid #00f3ff; border-right:2px solid #00f3ff;"></div>
            <span style="font-weight: bold; color: var(--neon-yellow, #fcee0a);">[ SYSTEM_ALERT ]</span> 
            <span id="networkWarningText">${message}</span>
        `;
        
        const container = document.querySelector(".container");
        if (container) {
            container.parentNode.insertBefore(banner, container);
        } else {
            document.body.insertBefore(banner, document.body.firstChild);
        }
    } else {
        document.getElementById("networkWarningText").innerText = message;
    }
}

function hideNetworkErrorBanner() {
    const banner = document.getElementById("networkWarningBanner");
    if (banner) {
        banner.remove();
    }
}

// Check network chain ID and request MetaMask to switch to Hardhat Localhost if needed
async function checkNetworkAndSwitch() {
    if (!provider) return false;
    try {
        const network = await provider.getNetwork();
        const chainId = network.chainId;
        
        // Hardhat Localhost Chain ID is 31337 (0x7a69 in hex)
        if (chainId !== 31337n && chainId !== 31337) {
            console.log("Current Chain ID:", chainId, "- Requesting switch to Hardhat Localhost...");
            try {
                await window.ethereum.request({
                    method: 'wallet_switchEthereumChain',
                    params: [{ chainId: '0x7a69' }],
                });
                // Re-get provider and signer after chain switch
                provider = new ethers.BrowserProvider(window.ethereum);
                signer = await provider.getSigner();
                contract = new ethers.Contract(contractAddress, contractABI, signer);
            } catch (switchError) {
                // Code 4902 indicates that the chain has not been added to MetaMask.
                if (switchError.code === 4902) {
                    try {
                        await window.ethereum.request({
                            method: 'wallet_addEthereumChain',
                            params: [{
                                chainId: '0x7a69',
                                chainName: 'Hardhat Localhost',
                                rpcUrls: ['http://127.0.0.1:8545'],
                                nativeCurrency: {
                                    name: 'Ethereum',
                                    symbol: 'ETH',
                                    decimals: 18
                                }
                            }],
                        });
                    } catch (addError) {
                        console.error("Failed to add network to MetaMask:", addError);
                        showNetworkErrorBanner("Please manually add and switch to Hardhat Localhost (Chain ID 31337) in MetaMask.");
                        return false;
                    }
                } else {
                    console.error("Failed to switch network:", switchError);
                    showNetworkErrorBanner("Please switch to the Hardhat Localhost network (Chain ID 31337) in MetaMask.");
                    return false;
                }
            }
        }
        hideNetworkErrorBanner();
        return true;
    } catch (err) {
        console.error("Error verifying network:", err);
        return false;
    }
}

// Initialization & Wallet Connection
async function initWeb3() {
    if (window.ethereum) {
        provider = new ethers.BrowserProvider(window.ethereum);
        try {
            const accounts = await provider.send("eth_requestAccounts", []);
            userAddress = accounts[0];
            signer = await provider.getSigner();
            contract = new ethers.Contract(contractAddress, contractABI, signer);
            
            connectBtn.classList.add("hidden");
            walletDisplay.classList.remove("hidden");
            walletDisplay.innerText = `${userAddress.substring(0, 6)}...${userAddress.substring(38)}`;
            
            const networkOk = await checkNetworkAndSwitch();
            if (networkOk) {
                await loadData();
            } else {
                historyList.innerHTML = '<div class="log-placeholder" style="color:red">ERROR_WRONG_NETWORK<br><span style="font-size: 0.8rem">Please switch MetaMask to Hardhat Localhost (Chain ID 31337)</span></div>';
            }
        } catch (err) {
            console.error("Wallet connection failed:", err);
            alert("Connection failed. Check console.");
        }
    } else {
        alert("MetaMask is not installed. Please install it to use this DApp.");
    }
}

connectBtn.addEventListener("click", initWeb3);

// Submit Trade
tradeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!contract) return alert("Connect wallet first!");

    const bal = document.getElementById("tradeBalance").value;
    const type = document.getElementById("tradeType").value;
    const asset = document.getElementById("tradeAsset").value;
    const pnl = document.getElementById("tradePnl").value;

    const btn = tradeForm.querySelector("button[type='submit']");
    const origText = btn.innerHTML;

    try {
        const networkOk = await checkNetworkAndSwitch();
        if (!networkOk) return alert("Please switch MetaMask to Hardhat Localhost (Chain ID 31337) first!");

        btn.disabled = true;
        btn.innerHTML = `<span class="btn-text">SYNCING_TX...</span>`;

        // Parse inputs to correct Types
        const tx = await contract.addTradeRecord(BigInt(bal), type, asset, BigInt(pnl));
        await tx.wait();
        
        btn.disabled = false;
        btn.innerHTML = origText;
        
        alert("Trade record added successfully!");
        tradeForm.reset();
        await loadData();
    } catch (err) {
        console.error(err);
        alert("Failed to emit trade Tx: " + (err.reason || err.message || err));
        
        btn.disabled = false;
        btn.innerHTML = origText;
    }
});

// Submit NFT
nftForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!contract) return alert("Connect wallet first!");

    const bal = document.getElementById("nftBalance").value;
    const name = document.getElementById("nftName").value;
    const amt = document.getElementById("nftAmount").value;

    const btn = nftForm.querySelector("button[type='submit']");
    const origText = btn.innerHTML;

    try {
        const networkOk = await checkNetworkAndSwitch();
        if (!networkOk) return alert("Please switch MetaMask to Hardhat Localhost (Chain ID 31337) first!");

        btn.disabled = true;
        btn.innerHTML = `<span class="btn-text">SYNCING_TX...</span>`;

        // Balance parsed as standard BigInt, Amount parsed using parseEther for decimals
        const parsedAmount = ethers.parseEther(amt);
        const tx = await contract.addNFTRecord(BigInt(bal), name, parsedAmount);
        await tx.wait();

        btn.disabled = false;
        btn.innerHTML = origText;

        alert("NFT record added successfully!");
        nftForm.reset();
        await loadData();
    } catch (err) {
        console.error(err);
        alert("Failed to emit NFT Tx: " + (err.reason || err.message || err));

        btn.disabled = false;
        btn.innerHTML = origText;
    }
});

// Load & Process Data
async function loadData() {
    if (!contract || !userAddress || contractAddress === "YOUR_CONTRACT_ADDRESS_HERE") {
        historyList.innerHTML = '<div class="log-placeholder">WAITING_FOR_METAMASK_OR_TX...<br><span style="color:red; font-size: 0.8rem">Make sure you updated contractAddress in app.js</span></div>';
        return;
    }

    historyList.innerHTML = '<div class="log-placeholder">FETCHING_ONCHAIN_DATA...</div>';
    
    try {
        const rawTrades = await contract.getUserTrades(userAddress);
        const rawNFTs = await contract.getUserNFTs(userAddress);

        // Normalize Data
        const trades = rawTrades.map(t => ({
            type: 'trade',
            totalBalance: Number(t.totalBalance),
            tradeType: t.tradeType,
            assetName: t.assetName,
            time: Number(t.tradeTime) * 1000,
            pnl: Number(t.pnl)
        }));

        const nfts = rawNFTs.map(n => ({
            type: 'nft',
            totalBalance: Number(n.totalBalance),
            nftName: n.nftName,
            time: Number(n.tradeTime) * 1000,
            amount: Number(ethers.formatEther(n.amount))
        }));

        const allRecords = [...trades, ...nfts].sort((a, b) => b.time - a.time);

        renderHistory(allRecords);
        renderCharts(trades, allRecords.sort((a, b) => a.time - b.time)); // Ascending for charts
    } catch (err) {
        console.error("Error loading data:", err);
        historyList.innerHTML = '<div class="log-placeholder" style="color:red">ERROR_FETCHING_DATA</div>';
    }
}

// Render UI Log
function renderHistory(records) {
    if (records.length === 0) {
        historyList.innerHTML = '<div class="log-placeholder">NO_RECORDS_FOUND</div>';
        return;
    }

    historyList.innerHTML = records.map(r => {
        const dateStr = new Date(r.time).toLocaleString();
        
        if (r.type === 'trade') {
            const isPos = r.pnl >= 0;
            const pnlClass = isPos ? 'pnl-positive' : 'pnl-negative';
            const badgeClass = r.tradeType.toUpperCase() === 'BUY' ? 'badge-buy' : 'badge-sell';
            return `
                <div class="log-item">
                    <div class="log-meta">
                        [${dateStr}] <br> BAL: $${r.totalBalance}
                    </div>
                    <div class="log-main">
                        <span class="log-badge ${badgeClass}">${r.tradeType}</span>
                        <span>${r.assetName}</span>
                    </div>
                    <div class="log-pnl ${pnlClass}">
                        ${isPos ? '+' : ''}${r.pnl} USD
                    </div>
                </div>
            `;
        } else {
            return `
                <div class="log-item nft">
                    <div class="log-meta">
                        [${dateStr}] <br> BAL: $${r.totalBalance}
                    </div>
                    <div class="log-main">
                        <span class="log-badge badge-nft">NFT</span>
                        <span>${r.nftName}</span>
                    </div>
                    <div class="log-pnl" style="color: var(--neon-yellow);">
                        ${r.amount} ETH/USD
                    </div>
                </div>
            `;
        }
    }).join("");
}

// Render Charts
function renderCharts(trades, allTimeline) {
    const colorPink = '#ff00ea';
    const colorBlue = '#00f3ff';
    const gridColor = 'rgba(0, 243, 255, 0.1)';

    // PNL Chart (Trades Only)
    const pnlCtx = document.getElementById('pnlChart').getContext('2d');
    let cumPnl = 0;
    
    const tradesAsc = [...trades].sort((a, b) => a.time - b.time);
    
    const pnlData = tradesAsc.map(t => {
        cumPnl += t.pnl;
        return {
            x: new Date(t.time).toLocaleDateString(),
            y: cumPnl,
            rawLabel: t.assetName
        }
    });

    if (pnlChartInstance) pnlChartInstance.destroy();
    
    Chart.defaults.color = 'rgba(255, 255, 255, 0.7)';
    Chart.defaults.font.family = 'Rajdhani';

    pnlChartInstance = new Chart(pnlCtx, {
        type: 'line',
        data: {
            labels: pnlData.map(d => d.x),
            datasets: [{
                label: 'Cumulative PNL (Trades)',
                data: pnlData.map(d => d.y),
                borderColor: colorPink,
                backgroundColor: 'rgba(255, 0, 234, 0.1)',
                borderWidth: 2,
                tension: 0.3,
                fill: true,
                pointBackgroundColor: colorPink,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { grid: { color: gridColor } },
                x: { grid: { color: gridColor } }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(ctx) {
                            return ` PNL: $${ctx.raw} (Trade: ${pnlData[ctx.dataIndex].rawLabel})`;
                        }
                    }
                }
            }
        }
    });

    // Balance Chart (Trade + NFTs)
    const balCtx = document.getElementById('balanceChart').getContext('2d');
    
    const balData = allTimeline.map(t => ({
        x: new Date(t.time).toLocaleDateString(),
        y: t.totalBalance,
        label: t.type === 'nft' ? `NFT: ${t.nftName}` : `Trade: ${t.assetName}`
    }));

    if (balanceChartInstance) balanceChartInstance.destroy();

    balanceChartInstance = new Chart(balCtx, {
        type: 'line',
        data: {
            labels: balData.map(d => d.x),
            datasets: [{
                label: 'Total Account Balance',
                data: balData.map(d => d.y),
                borderColor: colorBlue,
                backgroundColor: 'rgba(0, 243, 255, 0.1)',
                borderWidth: 2,
                tension: 0.3,
                fill: true,
                pointBackgroundColor: colorBlue,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { grid: { color: gridColor } },
                x: { grid: { color: gridColor } }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(ctx) {
                            return ` Bal: $${ctx.raw} (${balData[ctx.dataIndex].label})`;
                        }
                    }
                }
            }
        }
    });
}

// Reactivity Event Listeners for MetaMask
if (window.ethereum) {
    window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length === 0) {
            userAddress = null;
            signer = null;
            contract = null;
            connectBtn.classList.remove("hidden");
            walletDisplay.classList.add("hidden");
            historyList.innerHTML = '<div class="log-placeholder">WAITING_FOR_METAMASK...</div>';
            hideNetworkErrorBanner();
        } else {
            userAddress = accounts[0];
            walletDisplay.innerText = `${userAddress.substring(0, 6)}...${userAddress.substring(38)}`;
            if (provider) {
                provider.getSigner().then(async (s) => {
                    signer = s;
                    contract = new ethers.Contract(contractAddress, contractABI, signer);
                    const networkOk = await checkNetworkAndSwitch();
                    if (networkOk) {
                        await loadData();
                    }
                });
            }
        }
    });

    window.ethereum.on('chainChanged', () => {
        // Standard practice: reload page when chain changes to reset state
        window.location.reload();
    });
}

// Autoconnect if permissions already granted on load
async function checkConnection() {
    if (window.ethereum) {
        try {
            provider = new ethers.BrowserProvider(window.ethereum);
            const accounts = await provider.send("eth_accounts", []);
            if (accounts.length > 0) {
                await initWeb3();
            }
        } catch (err) {
            console.error("Error checking connection:", err);
        }
    }
}

window.addEventListener("load", checkConnection);
