const mongoose = require("mongoose");

const TokenSchema = new mongoose.Schema({
  id_token: String,
  refresh_token: String,
  expires_at: Number
}, { timestamps: true });

module.exports = mongoose.model("BkashToken", TokenSchema);
