import express from "express";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// === Generate Access Token ===
async function getAccessToken() {
  const auth = Buffer.from(`${process.env.CONSUMER_KEY}:${process.env.CONSUMER_SECRET}`).toString("base64");
  const res = await axios.get(
    "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
    { headers: { Authorization: `Basic ${auth}` } }
  );
  return res.data.access_token;
}

// === Initiate STK Push ===
app.post("/pay", async (req, res) => {
  const { phone, amount } = req.body;

  try {
    const token = await getAccessToken();
    const response = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      {
        BusinessShortCode: process.env.SHORTCODE,
        Password: process.env.PASSWORD,
        Timestamp: process.env.TIMESTAMP,
        TransactionType: "CustomerPayBillOnline",
        Amount: amount,
        PartyA: phone,
        PartyB: process.env.SHORTCODE,
        PhoneNumber: phone,
        CallBackURL: `${process.env.BASE_URL}/callback`,
        AccountReference: "NETLANDS_WIFI",
        TransactionDesc: "WiFi Access"
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    res.json({ success: true, message: "STK Push sent", data: response.data });
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({ success: false, error: "Payment initiation failed" });
  }
});

// === Handle Callback ===
app.post("/callback", (req, res) => {
  console.log("M-Pesa Callback received:", req.body);
  res.json({ message: "Callback acknowledged" });
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
