# NEAR USDC Transfer Script

A JavaScript script for transferring USDC tokens on the NEAR blockchain using modern @near-js packages.

## Features

- Transfers USDC from a NEAR account to a deposit address
- Registers the recipient with the USDC contract storage
- Uses the latest @near-js packages (v2.2.6) for modern NEAR integration
- Command-line interface with configurable amount and destination

## Prerequisites

- Node.js (v16 or higher)
- A NEAR account with USDC tokens
- NEAR private key for the sending account

## Installation

1. Clone the repository:
```bash
git clone https://github.com/envin3/near-transfer-script.git
cd near-transfer-script
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and add your NEAR private key:
```bash
NEAR_PRIVATE_KEY='your_private_key_here'
```

## Usage

Run the script with the USDC amount and destination account:

```bash
node transfer.js <amount> <destination-account>
```

### Examples

Transfer 0.001 USDC to `someone.near`:
```bash
node transfer.js 0.001 someone.near
```

Transfer 1.5 USDC to `example.near`:
```bash
node transfer.js 1.5 example.near
```

## How It Works

The script performs three sequential transactions:

1. **Obtain deposit-address**: The deposit address is obtained via the ChainDefuser bridge API based on the destination account.
2. **Storage Deposit**: Registers the deposit address with the USDC contract
3. **USDC Transfer**: Transfers the specified USDC amount to the deposit address

## Environment Variables

- `NEAR_PRIVATE_KEY`: Your NEAR account private key (required)
