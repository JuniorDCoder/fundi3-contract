// Anchor "migrations" entrypoint — runs after `anchor deploy`.
// Add one-time on-chain setup here (e.g. calling `initializeRegistry`)
// once the program is deployed to devnet/mainnet.

import * as anchor from "@coral-xyz/anchor";

module.exports = async function (provider: anchor.AnchorProvider) {
  anchor.setProvider(provider);
};
