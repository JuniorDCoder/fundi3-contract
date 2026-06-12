# Fundi3 Contracts (Solana / Anchor)

On-chain workspace for Fundi3 — currently a scaffolded **certificate registry**
program (`programs/fundi3_certificates`) that records course completions as
PDAs. It's a real, buildable starting point for the eventual Metaplex
compressed-NFT certificate flow described in `CLAUDE.md` — not the final thing.

## One-time toolchain setup

You need Rust, the Solana CLI, and Anchor CLI (via `avm`):

```bash
# 1. Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source "$HOME/.cargo/env"

# 2. Solana CLI
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"

# 3. Anchor CLI (via the Anchor Version Manager)
cargo install --git https://github.com/coral-xyz/anchor avm --locked --force
avm install latest
avm use latest

# 4. A local devnet keypair (used as the default deploy/test wallet)
solana-keygen new
solana config set --url devnet
```

## Build & test

```bash
cd contracts
yarn install   # or npm install
anchor build
anchor keys list   # copy the printed program id into Anchor.toml AND lib.rs (declare_id!)
anchor build       # rebuild so the IDL/program embed the real id
anchor test
```

`anchor test` spins up a local validator, deploys the program, and runs
`tests/fundi3_certificates.ts`, which initializes the registry and records a
sample certificate.

## Layout

- `programs/fundi3_certificates/src/lib.rs` — the program: `initialize_registry`
  (creates the global registry PDA) and `record_certificate` (creates a PDA per
  student+course recording an issuance timestamp + metadata URI)
- `tests/` — Mocha/Chai + `@coral-xyz/anchor` integration tests
- `migrations/deploy.ts` — one-time on-chain setup hook run by `anchor deploy`
# fundi3-contract
