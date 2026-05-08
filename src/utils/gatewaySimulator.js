const { randomInt } = require("crypto");

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function simulateGatewayPayment() {
  const delay = randomInt(300, 2000);
  await sleep(delay);

  const pick = randomInt(1, 101);

  if (pick <= 55) {
    return { outcome: "success", gatewayReference: `gw_${Date.now()}` };
  }

  if (pick <= 85) {
    return { outcome: "failed", reason: "Gateway rejected transaction" };
  }

  throw new Error("Gateway timeout");
}

module.exports = {
  simulateGatewayPayment
};
