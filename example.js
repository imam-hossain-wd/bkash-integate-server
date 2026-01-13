const express = require("express");
var morgan = require("morgan");
var morganBody = require("morgan-body");
const bodyParser = require("body-parser");
var rp = require("request-promise");

const app = express();
const port = 8080;

app.use(morgan("combined"));
morganBody(app);
app.use(express.static("public"));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

async function getToken() {
  var options = {
    method: "POST",
    url: "https://checkout.sandbox.bka.sh/v1.2.0-beta/checkout/token/grant",
    headers: {
      password: "sandboxTestPassword",
      username: "sandboxTestUser"
    },
    json: { app_key: "sandboxAppKay", app_secret: "sandboxAppSecret" }
  };

  const tokenObj = await rp(options);
  return tokenObj.id_token;
}

app.post("/createRequest", async (req, res) => {
  const reqBody = req.body;
  const token = await getToken();

  var options = {
    method: "POST",
    url: "https://checkout.sandbox.bka.sh/v1.2.0-beta/checkout/payment/create",
    headers: {
      "x-app-key": "sandboxAppKay",
      authorization: token
    },
    json: reqBody
  };

  const body = await rp(options);
  res.json(body);
});

app.post("/executeRequest", async (req, res) => {
  const paymentID = req.body.paymentID;
  const token = await getToken();

  var options = {
    method: "POST",
    url: `https://checkout.sandbox.bka.sh/v1.2.0-beta/checkout/payment/execute/${paymentID}`,
    headers: {
      "x-app-key": "sandboxAppKay",
      authorization: token
    }
  };

  const body = await rp(options);
  res.json(body);
});

app.listen(port, () => console.log(`App listening on port ${port}!`));





// # Bkash Api Integation

// ---

// ### *Sandbox Customer Wallet*

// ---

// Wallet : 01877722345

// ### *Sandbox Credentials*

// ---

// Username : 01770618567

// Password : D7DaC<*E*eG

// App Key :0vWQuCRGiUX7EPVjQDr0EUAYtc

// App Secret Key :jcUNPBgbcqEDedNKdvE4G1cAK7D3hCjmJccNPZZBq96QIxxwAMEx

// ### Sandbox Api URL

// ---

// *Create Payment API :* https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout/create

// *Execute Payment API :* https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout/execute

// *Grant Token API :* https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout/token/grant

// *Query Payment API :* https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout/payment/status

// *Refresh Token API :* https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout/token/refresh

// *Refund API :* https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout/payment/refund

// *Refund Status API :* https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout/payment/refund 