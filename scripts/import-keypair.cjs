#!/usr/bin/env node
// Imports a base58-encoded Solana secret key (the format MetaMask/Phantom
// export) into a Solana CLI-compatible keypair JSON file.
//
// The key is read with echo disabled (never printed, never logged) and only
// the resulting PUBLIC key is shown for verification.
//
// Usage: node scripts/import-keypair.cjs <output-path>

const fs = require("fs");
const path = require("path");
const bs58 = require(path.join(__dirname, "..", "node_modules", "bs58"));
const { Keypair } = require(path.join(__dirname, "..", "node_modules", "@solana", "web3.js"));

const outPath = process.argv[2];
if (!outPath) {
  console.error("Usage: node scripts/import-keypair.cjs <output-path>");
  process.exit(1);
}

function readSecret(promptText) {
  return new Promise((resolve) => {
    process.stdout.write(promptText);
    const stdin = process.stdin;
    stdin.resume();
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    let input = "";
    const onData = (char) => {
      if (char === "\n" || char === "\r" || char === "") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(input.trim());
      } else if (char === "") {
        process.exit(1);
      } else if (char === "") {
        input = input.slice(0, -1);
      } else {
        input += char;
      }
    };
    stdin.on("data", onData);
  });
}

(async () => {
  const secret = await readSecret(
    "Paste your base58 private key (input hidden, press Enter): ",
  );

  let bytes;
  try {
    bytes = bs58.default ? bs58.default.decode(secret) : bs58.decode(secret);
  } catch (e) {
    console.error("Could not decode as base58:", e.message);
    process.exit(1);
  }

  if (bytes.length !== 64 && bytes.length !== 32) {
    console.error(
      `Unexpected key length (${bytes.length} bytes) — expected 64 (full secret key) or 32 (seed).`,
    );
    process.exit(1);
  }

  const keypair =
    bytes.length === 64
      ? Keypair.fromSecretKey(Uint8Array.from(bytes))
      : Keypair.fromSeed(Uint8Array.from(bytes));

  fs.writeFileSync(outPath, JSON.stringify(Array.from(keypair.secretKey)));
  fs.chmodSync(outPath, 0o600);

  console.log(`Wrote keypair to ${outPath}`);
  console.log(`Public key: ${keypair.publicKey.toBase58()}`);
})();
