const express = require("express");
const axios = require("axios");
const router = express.Router();
const BkashToken = require("../models/BkashToken");
require("dotenv").config();

const {
    BKASH_APP_KEY,
    BKASH_APP_SECRET,
    BKASH_GRANT_TOKEN_URL,
    BKASH_REFRESH_TOKEN_URL,
    BKASH_CREATE_PAYMENT_URL,
    BKASH_EXECUTE_PAYMENT_URL,
    BKASH_CALLBACK_URL,
} = process.env;

async function getToken() {
    return await BkashToken.findOne();
}

async function saveToken(data) {
    const now = Math.floor(Date.now() / 1000);
    let token = await BkashToken.findOne();

    const tokenData = {
        id_token: data.id_token,
        refresh_token: data.refresh_token,
        expires_at: now + 3600 - 10,
    };

    if (token) Object.assign(token, tokenData);
    else token = new BkashToken(tokenData);

    await token.save();
    return tokenData.id_token;
}


// 1.create-payment post route api request send korbe 
// 2.get token function sandbox -> POST REQUEST -> TOKEN RETURN 
// 3. THEN TOKEN SAVE IN DATABASE 
// 4. CREATE-PAYMENT BKASH SERVER -> POST REQUEST -> RETURN RESPONSE -> PAYMENTID 
// 5. IF PAYMENT ID -> RETURN FRONTEND CALLBACK URL 
// 6.   

// -------------------------------------------------------------------------------------------------------
//                                            ensureToken 
//--------------------------------------------------------------------------------------------------------

async function ensureToken() {
    const token = await getToken();
    const now = Math.floor(Date.now() / 1000);

    // console.log(token, '************* token ******************')
    // console.log(token?.id_token, '######## token id #############')

    if (token && token.expires_at > now) {
        return token.id_token;
    }

    if (token?.refresh_token) {
        try {
            const res = await axios.post(
                BKASH_REFRESH_TOKEN_URL,
                {
                    app_key: BKASH_APP_KEY,
                    refresh_token: token.refresh_token
                },
                {
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json",
                        "username": process.env.BKASH_USERNAME,
                        "password": process.env.BKASH_PASSWORD
                    }
                }
            );

            console.log(res.data, 'res.data')

            return await saveToken(res.data);
        } catch (error) {
            console.log("Refresh failed, requesting new token…");
        }
    }

    /// Generate new token
    const response = await axios.post(
        BKASH_GRANT_TOKEN_URL,
        {
            app_key: BKASH_APP_KEY,
            app_secret: BKASH_APP_SECRET
        },
        {
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                "username": process.env.BKASH_USERNAME,
                "password": process.env.BKASH_PASSWORD
            }
        }
    );

    // console.log(response, 'response---')

    return await saveToken(response.data);
}

// -------------------------------------------------------------------------------------------------------
//                                           create payment
//--------------------------------------------------------------------------------------------------------

router.post("/create-payment", async (req, res) => {
    try {
        // const { amount } = req.body;
        const token = await ensureToken();
        const amount = 1000;

        const response = await axios.post(
            BKASH_CREATE_PAYMENT_URL,
            {
                mode: "0011", // important for standard checkout
                amount: String(amount),
                currency: "BDT",
                payerReference: "01877722345",
                intent: "sale",
                merchantInvoiceNumber: "INV-" + Date.now(),
                callbackURL: BKASH_CALLBACK_URL
            },
            {
                headers: {
                    "Authorization": token,
                    "X-APP-Key": BKASH_APP_KEY,
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "username": process.env.BKASH_USERNAME
                }
            }
        );
        // console.log("🟢 Create Payment Response:");
        // console.log(response?.data, "payment response data-------------");
        return res.json(response.data);
    } catch (err) {
        console.error("❌ Create Payment ERROR:");
        console.error(err.response?.data || err.message);

        return res.status(500).json({
            error: true,
            message: err.response?.data || err.message
        });
    }
});


// -------------------------------------------------------------------------------------------------------
//                                           Execute Payment
//--------------------------------------------------------------------------------------------------------
router.post("/execute-payment", async (req, res) => {
    try {
        const token = await ensureToken();
        console.log(token, 'token execute token')
        const { paymentID } = req.body;
        console.log(paymentID, 'paymentID----------------------')

        const response = await axios.post(
            BKASH_EXECUTE_PAYMENT_URL,
            { paymentID },
            {
                headers: {
                    "Authorization": token,
                    "X-APP-Key": BKASH_APP_KEY,
                    "Content-Type": "application/json"
                }
            }
        );
        console.log(response.data, "response.data execute````````````````")
        res.json(response.data);
    } catch (err) {
        res.status(500).json(err.response?.data || err.message);
    }
});


router.get("/callback", async (req, res) => {
    const { paymentID, status } = req.query;

    if (status !== "success") {
        return res.redirect("http://localhost:3000/payment-fail");
    }

    const executeRes = await axios.post(
        "http://localhost:5000/api/bkash/execute-payment",
        { paymentID }
    );

    if (executeRes.data?.trxID) {
        res.redirect("http://localhost:3000/payment-success");
    } else {
        res.redirect("http://localhost:3000/payment-fail");
    }
});

module.exports = router;
