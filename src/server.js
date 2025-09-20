const express = require("express");
const dotenv = require("dotenv");
const { ethers } = require("ethers");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const verifier = require("../utils/verifier");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

// MongoDB connection
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/voteapp";

mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log("Connected to MongoDB"))
.catch((err) => console.error("MongoDB connection error:", err));

function generateVoterID(length = 12) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let voterID = '';
  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * chars.length);
    voterID += chars[randomIndex];
  }
  return voterID;
}

// MongoDB User schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  age: Number,
  password: { type: String, required: true },
  address: { type: String, required: true },
  phone: { type: String, required: true },
  txHash: String,
  voterID: { type: String, default: generateVoterID },
});

const voteSchema = new mongoose.Schema({
  candidate: { type: String, required: true },
  party: { type: String, required: true },
  color: { type: String, required: true },
  voter: { type: String, required: true },
  symbol: { type: String }, // optional
  createdAt: { type: Date, default: Date.now },
});

const votes = mongoose.model("votes", voteSchema);

const User = mongoose.model("User", userSchema);

// Ethereum setup
const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:8545";
const PRIVATE_KEY = process.env.PRIVATE_KEY || "";

const provider = new ethers.JsonRpcProvider(RPC_URL);
const wallet = new ethers.Wallet(PRIVATE_KEY, provider);

// Register endpoint
app.post("/register", async (req, res) => {
  const { name, email, password, address, phone } = req.body;

  if (!name || !email || !password || !address || !phone) {
    return res.status(400).json({ success: false, error: "All fields are required" });
  }

  try {
    // Sending a dummy transaction to self
    const tx = await wallet.sendTransaction({
      to: wallet.address,
      value: 0,
    });

    await tx.wait();

    // Save user to MongoDB
    const newUser = new User({
      name,
      email,
      address,
      phone,
      password: await bcrypt.hash(password, 10),
      txHash: tx.hash,
      voterID: generateVoterID(),
    });

    await newUser.save();

    res.status(201).json({ success: true, txHash:tx.hash });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, error: "Email is required" });
  }

  try {
    const user = await User.findOne({ email });
    console.log(user.password, password);
    if (!bcrypt.compare(password, user.password)) {
      return res.status(401).json({ success: false, error: "Invalid password" });
    }

    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    // Perform dummy blockchain transaction for login
    const tx = await wallet.sendTransaction({
      to: wallet.address,
      value: 0,
    });
    await tx.wait();

    // Update user's txHash for login activity
    user.txHash = tx.hash;
    await user.save();

    res.status(200).json({ success: true, token: tx.hash, voterID: user.voterID });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/check-voter", async (req, res) => {
  try {
    const { voterId } = req.body;

    if (!voterId) {
      return res.status(400).json({ success: false, message: "Voter ID is required" });
    }

    const voter = await User.findOne({ voterID: voterId });

    if (voter) {
      return res.json({ success: true, exists: true });
    } else {
      return res.json({ success: false, exists: false });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

app.post("/add-candidate", async (req, res) => {
  try {
    const { svgColor, candidate, party, voterID } = req.body;
    console.log(req.body)

    if (!party) {
      return res.status(400).json({ success: false, message: "Name and party are required" });
    }

    const newCandidate = new votes({ name:"TADXFTU7ERGP", party, color:svgColor, candidate, voter:voterID });
    await newCandidate.save();

    res.status(201).json({ success: true, candidate: newCandidate });
  } catch (error) {
    console.error("Error adding candidate:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
