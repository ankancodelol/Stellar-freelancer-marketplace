# Talent Mesh

Full-stack Stellar freelancer marketplace built with React, Vite, Freighter, and a Soroban smart contract.

![Talent Mesh Dashboard](docs/app-dashboard.png)
![Stellar Expert Contract](docs/stellar-expert.png)

## Overview

Talent Mesh lets a client create a gig on Stellar testnet, lets a freelancer accept and submit work, and then lets the client approve the work and close the gig on-chain. The frontend handles the dashboard, wallet connection, and transaction signing, while the Soroban contract stores and enforces the gig workflow.

## Why This Is Full Stack

Yes, this project is full stack.

- Frontend: React + Vite dashboard in [`src`](src)
- Web3 integration layer: Stellar and Freighter helpers in [`lib/stellar.js`](lib/stellar.js)
- Smart contract backend: Soroban contract in [`contract/contracts/src/lib.rs`](contract/contracts/src/lib.rs)
- On-chain persistence: gig data, state transitions, and permissions live in the deployed contract

## Project Highlights

- Create gigs on-chain from a polished dashboard
- Connect Freighter wallet for signing
- Browse gigs from the Gig Board
- Accept gigs as a freelancer
- Submit completed work
- Approve and close gigs as the client
- Fallback sample gig in the UI so the board never feels empty during demos

## Contract Details

| Item | Value |
| --- | --- |
| Contract ID | `CDFBZMGAGQ2Y3H5KZ2DZGYV7FCZD56H32K5PRQKFLI73IQHH6PXZ2DG2` |
| Stellar Expert | https://stellar.expert/explorer/testnet/contract/CDFBZMGAGQ2Y3H5KZ2DZGYV7FCZD56H32K5PRQKFLI73IQHH6PXZ2DG2 |
| Wallet Address | `GBHSTATUMX5BC6LF5O32SFADYR3HTSE3AOSPOV7CI4RGGDRX34CIKFYD` |
| Network | Stellar Testnet |

## Tech Stack

- React 19
- Vite 8
- `@stellar/freighter-api`
- `@stellar/stellar-sdk`
- Soroban smart contract in Rust
- Stellar Expert for deployment visibility

## Workflow

### 1. Connect wallet

The app asks Freighter for permission and uses the connected public key as the acting wallet for write transactions.

### 2. Create a gig

The client fills in:

- Gig ID
- Project title
- Detailed description
- Budget

The frontend calls `create_gig` through [`lib/stellar.js`](lib/stellar.js), and the contract stores the gig with status `open`.

### 3. Show the gig on the board

The Gig Board loads gig IDs from the contract and then fetches each gig to display:

- title
- description
- client
- freelancer
- budget
- current status

If no on-chain gigs exist yet, the UI shows sample data so the board remains useful for demos and presentations.

### 4. Accept the gig

A freelancer accepts the gig, which calls `accept_gig`. The contract records the freelancer address and moves the status from `open` to `active`.

### 5. Submit work

The freelancer calls `submit_work`, and the contract changes the status from `active` to `review`.

### 6. Approve and release

The client calls `approve_work`, and the contract marks the gig as `closed`.

## Smart Contract Methods

The Soroban contract currently exposes:

- `create_gig`
- `accept_gig`
- `submit_work`
- `approve_work`
- `get_gig`
- `list_gigs`

State progression:

`open -> active -> review -> closed`

## Architecture

```text
React UI (src/App.jsx)
  -> Stellar integration layer (lib/stellar.js)
  -> Freighter wallet for auth + signatures
  -> Soroban contract (contract/contracts/src/lib.rs)
  -> Stellar testnet
  -> Stellar Expert explorer
```

## Project Structure

```text
.
|- contract/
|  |- Cargo.toml
|  |- contracts/
|  |  |- Cargo.toml
|  |  |- Makefile
|  |  |- src/
|  |  |  |- lib.rs
|  |  |  `- test.rs
|  `- README.md
|- docs/
|  |- app-dashboard.png
|  `- stellar-expert.png
|- lib/
|  `- stellar.js
|- public/
|- src/
|  |- App.css
|  |- App.jsx
|  `- assets/
|- package.json
`- README.md
```

## Local Setup

### Prerequisites

- Node.js
- npm
- Freighter wallet browser extension

### Install

```bash
npm install
```

### Run the frontend

```bash
npm run dev
```

### Build the frontend

```bash
npm run build
```

## Contract Integration Notes

- Read calls are simulated against Stellar testnet.
- Write calls are signed through Freighter.
- The app uses the deployed contract ID already configured in [`lib/stellar.js`](lib/stellar.js).
- The explorer link above points to the live testnet contract deployment.

## Demo Flow

If you want a fast walkthrough:

1. Open the app.
2. Connect Freighter.
3. Create a gig from the `Post Gig` tab.
4. Open `Gig Board` and refresh.
5. Accept the gig from `Manage & Work`.
6. Submit work.
7. Approve and close the gig.

## Status

This repository already combines UI, contract logic, wallet integration, and deployed testnet contract details, so it is ready to present as a full-stack Stellar dApp project.
