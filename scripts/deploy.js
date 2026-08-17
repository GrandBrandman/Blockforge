const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  const TradingRecord = await hre.ethers.getContractFactory("TradingRecord");
  const tradingRecord = await TradingRecord.deploy();
  await tradingRecord.waitForDeployment();

  const address = await tradingRecord.getAddress();
  console.log("TradingRecord deployed to:", address);

  // Automatically update the frontend contract address
  try {
    const appJsPath = path.join(__dirname, "../frontend/app.js");
    if (fs.existsSync(appJsPath)) {
      let appJs = fs.readFileSync(appJsPath, "utf8");
      appJs = appJs.replace(/const contractAddress = "[^"]*";/, `const contractAddress = "${address}";`);
      fs.writeFileSync(appJsPath, appJs, "utf8");
      console.log("Successfully updated contractAddress in frontend/app.js to:", address);
    } else {
      console.warn("frontend/app.js not found at:", appJsPath);
    }
  } catch (err) {
    console.error("Error updating frontend/app.js contract address:", err);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
