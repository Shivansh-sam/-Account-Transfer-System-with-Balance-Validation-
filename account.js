const express = require("express");
const mongoose = require("mongoose");
const bodyParser = require("body-parser");

const app = express();
app.use(bodyParser.json());

// ===== MongoDB Connection =====
mongoose.connect("mongodb://localhost:27017/bankdb", {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => console.log("✅ Connected to MongoDB"))
  .catch(err => console.error("❌ MongoDB connection failed:", err));

// ===== Account Schema =====
const accountSchema = new mongoose.Schema({
  name: String,
  balance: Number
});

const Account = mongoose.model("Account", accountSchema);

// ===== Route: Create Account =====
app.post("/create", async (req, res) => {
  try {
    const { name, balance } = req.body;
    const account = new Account({ name, balance });
    await account.save();
    res.json({ message: "Account created successfully!", account });
  } catch (err) {
    res.status(500).json({ error: "Error creating account." });
  }
});

// ===== Route: View All Accounts =====
app.get("/accounts", async (req, res) => {
  const accounts = await Account.find();
  res.json(accounts);
});

// ===== Route: Transfer Money =====
app.post("/transfer", async (req, res) => {
  try {
    const { from, to, amount } = req.body;

    // Validate amount
    if (amount <= 0) {
      return res.status(400).json({ error: "Amount must be greater than zero." });
    }

    // Find both accounts
    const sender = await Account.findOne({ name: from });
    const receiver = await Account.findOne({ name: to });

    if (!sender || !receiver) {
      return res.status(404).json({ error: "Sender or receiver account not found." });
    }

    // Check balance
    if (sender.balance < amount) {
      return res.status(400).json({ error: "Insufficient balance in sender account." });
    }

    // Perform logical sequential updates
    sender.balance -= amount;
    receiver.balance += amount;

    // Save updates sequentially
    await sender.save();
    await receiver.save();

    res.json({
      message: `✅ Transfer of ₹${amount} from ${from} to ${to} successful!`,
      senderBalance: sender.balance,
      receiverBalance: receiver.balance
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error processing transfer." });
  }
});

// ===== Start Server =====
app.listen(3000, () => {
  console.log("🚀 Server running on http://localhost:3000");
});
