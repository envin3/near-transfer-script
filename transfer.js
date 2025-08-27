import axios from 'axios';
import dotenv from 'dotenv';
import { Account } from '@near-js/accounts';
import { InMemoryKeyStore } from '@near-js/keystores';
import { JsonRpcProvider } from '@near-js/providers';
import { KeyPair } from '@near-js/crypto';
import { parseNearAmount } from '@near-js/utils';
import { KeyPairSigner } from '@near-js/signers';
import { actionCreators, createTransaction } from '@near-js/transactions';

dotenv.config();

const USDC_CONTRACT = '17208628f84f5d6ad33f0da3bbbeb27ffcb398eac501a31bd6ad2011e36133a1';
const SENDER_ACCOUNT = 'substance-test-1.near';

async function main() {
    const args = process.argv.slice(2);
    if (args.length !== 2) {
        console.error('Usage: node transfer.js <amount-USDC> <destination-account>');
        process.exit(1);
    }

    const amount = args[0];
    const destAccount = args[1];

    try {
        // Get deposit address
        const response = await axios.post('https://bridge.chaindefuser.com/rpc?method=deposit_address', {
            id: "1",
            jsonrpc: "2.0",
            method: "deposit_address",
            params: [{ account_id: destAccount, chain: "near:mainnet" }]
        });

        console.log(`Response data: ${JSON.stringify(response.data, null, 2)}`);

        const depositAddress = response.data.result.address;
        console.log(`Deposit address: ${depositAddress}`);

        // Setup NEAR connection using the new @near-js packages
        const provider = new JsonRpcProvider({ url: 'https://free.rpc.fastnear.com' });
        const keyStore = new InMemoryKeyStore();

        const privateKey = process.env.NEAR_PRIVATE_KEY;
        if (!privateKey) {
            throw new Error('NEAR_PRIVATE_KEY environment variable not set');
        }

        const keyPair = KeyPair.fromString(privateKey);
        await keyStore.setKey('mainnet', SENDER_ACCOUNT, keyPair);

        const signer = new KeyPairSigner(keyPair);

        const account = new Account(SENDER_ACCOUNT, provider, signer);

        const publicKey = keyPair.getPublicKey();

        // Register the deposit address with USDC contract
        const storageDeposit = parseNearAmount('0.00125');
        
        // Get fresh access key for storage deposit
        const accessKey2 = await provider.query({
            request_type: 'view_access_key',
            account_id: SENDER_ACCOUNT,
            public_key: keyPair.getPublicKey().toString(),
            finality: 'final'
        });
        
        const storageAction = actionCreators.functionCall(
            'storage_deposit',
            {
                account_id: depositAddress
            },
            BigInt('30000000000000'),
            BigInt(storageDeposit)
        );
        const storageTx = createTransaction(
            SENDER_ACCOUNT,
            publicKey,
            USDC_CONTRACT,
            BigInt(accessKey2.nonce) + BigInt(1),
            [storageAction],
            accessKey2.block_hash
        );
        const storageResult = await account.signAndSendTransaction(storageTx);
        console.log('Storage deposit successful');

        // USDC has 6 decimals
        const amountInSmallest = (parseFloat(amount) * 10 ** 6).toString();

        // Get fresh access key for ft_transfer
        const accessKey3 = await provider.query({
            request_type: 'view_access_key',
            account_id: SENDER_ACCOUNT,
            public_key: keyPair.getPublicKey().toString(),
            finality: 'final'
        });
        
        // Call ft_transfer
        const ftTransferAction = actionCreators.functionCall(
            'ft_transfer',
            {
                receiver_id: depositAddress,
                amount: amountInSmallest,
                memo: null
            },
            BigInt('300000000000000'),
            BigInt('1')
        );
        const ftTransferTx = createTransaction(
            SENDER_ACCOUNT,
            publicKey,
            USDC_CONTRACT,
            BigInt(accessKey3.nonce) + BigInt(1),
            [ftTransferAction],
            accessKey3.block_hash
        );
        const ftTransferResult = await account.signAndSendTransaction(ftTransferTx);
        console.log('Transfer successful:', ftTransferResult.transaction.hash);

    } catch (error) {
        console.error('Error:', error);
    }
}

main();
