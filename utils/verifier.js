// utils/verifyTransaction.js
const { ethers } = require("ethers");

/**
 * Verifies a transaction hash on the blockchain
 * @param {string} txHash - Transaction hash to verify
 * @param {string} rpcUrl - JSON-RPC provider URL (Hardhat, Infura, etc.)
 * @returns {Promise<object>} - Object with verification info
 */
async function verifyTransaction(txHash, rpcUrl = "http://127.0.0.1:8545") {
  try {
    const provider = new ethers.providers.JsonRpcProvider(rpcUrl);
    const receipt = await provider.getTransactionReceipt(txHash);

    if (!receipt) {
      return { verified: false, message: "Transaction not mined yet or invalid hash" };
    }

    return {
      verified: true,
      status: receipt.status === 1 ? "Success" : "Failed",
      blockNumber: receipt.blockNumber,
      from: receipt.from,
      to: receipt.to,
      gasUsed: receipt.gasUsed.toString(),
    };
  } catch (error) {
    return { verified: false, message: "Error verifying transaction", error: error.message };
  }
}

module.exports = verifyTransaction;
