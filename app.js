require('dotenv').config();

const express = require('express');
const bodyParser = require('body-parser');
const crypto = require('crypto');
const cors = require('cors');
const { db, admin } = require('./firebase');

const app = express();
const PORT = process.env.PORT || 3001;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

// Middleware
app.use(cors()); // Enable CORS for all routes
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Dummy API Key and Merchant Code for testing
const DUMMY_API_KEY = 'dummy_api_key_12345';
const DUMMY_MERCHANT_CODE = 'DUMMY';

// In-memory storage for transactions (fallback if Firebase not available)
let transactions = {};

// Firebase helper functions
async function saveTransaction(merchantOrderId, transactionData) {
    if (db) {
        try {
            await db.collection('transactions').doc(merchantOrderId).set({
                ...transactionData,
                createdAt: admin.firestore.FieldValue.serverTimestamp()
            });
            console.log(`Transaction ${merchantOrderId} saved to Firebase`);
        } catch (error) {
            console.error('Error saving to Firebase:', error);
            // Fallback to in-memory
            transactions[merchantOrderId] = transactionData;
        }
    } else {
        // Fallback to in-memory
        transactions[merchantOrderId] = transactionData;
    }
}

async function getTransaction(merchantOrderId) {
    if (!merchantOrderId || typeof merchantOrderId !== 'string' || merchantOrderId.trim() === '') {
        console.error('Invalid merchantOrderId:', merchantOrderId);
        return null;
    }

    if (db) {
        try {
            const doc = await db.collection('transactions').doc(merchantOrderId).get();
            if (doc.exists) {
                return doc.data();
            }
        } catch (error) {
            console.error('Error getting from Firebase:', error);
        }
    }
    // Fallback to in-memory
    return transactions[merchantOrderId];
}

async function updateTransaction(merchantOrderId, updateData) {
    if (!merchantOrderId || typeof merchantOrderId !== 'string' || merchantOrderId.trim() === '') {
        console.error('Invalid merchantOrderId for update:', merchantOrderId);
        return;
    }

    if (db) {
        try {
            console.log(`Firebase update attempt for ${merchantOrderId}:`, updateData);
            const result = await db.collection('transactions').doc(merchantOrderId).update({
                ...updateData,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
            console.log(`Firebase update result:`, result);
            console.log(`Transaction ${merchantOrderId} updated in Firebase`);

            // Verify the update
            const doc = await db.collection('transactions').doc(merchantOrderId).get();
            const updatedData = doc.data();
            console.log(`Verified Firebase data:`, { status: updatedData?.status, resultCode: updatedData?.resultCode });

        } catch (error) {
            console.error('Error updating Firebase:', error);
            console.error('Error details:', error.message);
            // Fallback to in-memory
            if (transactions[merchantOrderId]) {
                transactions[merchantOrderId] = { ...transactions[merchantOrderId], ...updateData };
                console.log(`Fallback: Updated in-memory storage`);
            }
        }
    } else {
        console.log('No Firebase DB, using in-memory storage');
        // Fallback to in-memory
        if (transactions[merchantOrderId]) {
            transactions[merchantOrderId] = { ...transactions[merchantOrderId], ...updateData };
        }
    }
}

// Helper function to generate signature
function generateSignature(merchantCode, orderId, amount, apiKey) {
    const data = merchantCode + orderId + amount + apiKey;
    return crypto.createHash('md5').update(data).digest('hex');
}

// Endpoint for creating payment (Inquiry)
app.post('/api/inquiry', async (req, res) => {
    const {
        merchantCode,
        paymentAmount,
        paymentMethod,
        merchantOrderId,
        productDetails,
        email,
        phoneNumber,
        customerVaName,
        callbackUrl,
        returnUrl,
        signature,
        expiryPeriod
    } = req.body;

    // Validate required fields
    if (!merchantCode || !paymentAmount || !paymentMethod || !merchantOrderId || !productDetails || !email || !callbackUrl || !returnUrl || !signature) {
        return res.status(400).json({
            statusCode: '01',
            statusMessage: 'Missing required parameters'
        });
    }

    // Validate signature (dummy validation - skip for testing)
    // const expectedSignature = generateSignature(merchantCode, merchantOrderId, paymentAmount, DUMMY_API_KEY);
    // if (signature !== expectedSignature) {
    //   return res.status(401).json({
    //     statusCode: '01',
    //     statusMessage: 'Invalid signature'
    //   });
    // }

    // Generate dummy reference and vaNumber
    const reference = `REF${Date.now()}`;
    const vaNumber = `7007${Math.floor(Math.random() * 1000000000).toString().padStart(9, '0')}`;

    // Store transaction
    const transactionData = {
        merchantCode,
        paymentAmount,
        paymentMethod,
        merchantOrderId,
        productDetails,
        email,
        phoneNumber,
        customerVaName,
        callbackUrl,
        returnUrl,
        reference,
        vaNumber,
        status: 'pending'
    };

    await saveTransaction(merchantOrderId, transactionData);    // Dummy response
    res.json({
        merchantCode,
        reference,
        paymentUrl: `${BASE_URL}/payment/${reference}`,
        vaNumber,
        amount: paymentAmount,
        statusCode: '00',
        statusMessage: 'SUCCESS'
    });
});

// Endpoint for callback
app.post('/api/callback', async (req, res) => {
    const {
        merchantCode,
        amount,
        merchantOrderId,
        productDetail,
        additionalParam,
        paymentCode,
        resultCode,
        merchantUserId,
        reference,
        signature,
        publisherOrderId
    } = req.body;

    // Validate required fields
    if (!merchantOrderId || typeof merchantOrderId !== 'string' || merchantOrderId.trim() === '') {
        return res.status(400).send('Invalid merchantOrderId');
    }

    // Validate signature (dummy validation - skip for testing)
    // const expectedSignature = generateSignature(merchantCode, amount, merchantOrderId, DUMMY_API_KEY);
    // if (signature !== expectedSignature) {
    //   return res.status(401).send('Invalid signature');
    // }    // Update transaction status
    console.log(`Attempting to update transaction ${merchantOrderId} with resultCode: ${resultCode}`);
    const transaction = await getTransaction(merchantOrderId);
    console.log(`Found transaction:`, transaction ? 'YES' : 'NO');

    if (transaction) {
        const newStatus = resultCode === '00' ? 'success' : 'failed';
        console.log(`Updating status to: ${newStatus}`);

        await updateTransaction(merchantOrderId, {
            status: newStatus,
            resultCode
        });

        console.log(`Transaction ${merchantOrderId} status updated to: ${newStatus}`);

        // Verify update
        const updatedTransaction = await getTransaction(merchantOrderId);
        console.log(`Verified status in DB: ${updatedTransaction?.status}`);
    } else {
        console.log(`Transaction ${merchantOrderId} not found for callback update`);
    }

    console.log('Callback received:', req.body);

    // Respond with success
    res.send('OK');
});

// Check transaction status
app.get('/api/transaction-status/:merchantOrderId', async (req, res) => {
    const { merchantOrderId } = req.params;

    // Validate merchantOrderId
    if (!merchantOrderId || typeof merchantOrderId !== 'string' || merchantOrderId.trim() === '') {
        return res.status(400).json({
            statusCode: '01',
            statusMessage: 'Invalid merchantOrderId'
        });
    }

    const transaction = await getTransaction(merchantOrderId);

    if (!transaction) {
        return res.status(404).json({
            statusCode: '01',
            statusMessage: 'Transaction not found'
        });
    }

    res.json({
        merchantOrderId,
        reference: transaction.reference,
        amount: transaction.paymentAmount,
        statusCode: transaction.status === 'success' ? '00' : '01',
        statusMessage: transaction.status === 'success' ? 'SUCCESS' : 'PENDING'
    });
});

// Debug endpoint to see all transactions
app.get('/api/debug/transactions', async (req, res) => {
    if (db) {
        try {
            const snapshot = await db.collection('transactions').get();
            const transactions = [];
            snapshot.forEach(doc => {
                transactions.push({ id: doc.id, ...doc.data() });
            });
            res.json(transactions);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    } else {
        res.json(transactions);
    }
});

// Dummy payment page
app.get('/payment/:reference', (req, res) => {
    const { reference } = req.params;
    const transaction = Object.values(transactions).find(t => t.reference === reference);

    if (!transaction) {
        return res.status(404).send('Transaction not found');
    }

    res.send(`
    <h1>Dummy Payment Page</h1>
    <p>Merchant Order ID: ${transaction.merchantOrderId}</p>
    <p>Amount: ${transaction.paymentAmount}</p>
    <p>VA Number: ${transaction.vaNumber}</p>
    <button onclick="simulatePayment()">Simulate Payment</button>
    <script>
      function simulatePayment() {
        fetch('/api/simulate-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ merchantOrderId: '${transaction.merchantOrderId}' })
        }).then(() => {
          alert('Payment simulated! Check callback.');
          window.location.href = '${transaction.returnUrl}';
        });
      }
    </script>
  `);
});

// Simulate callback for testing
app.post('/api/test-callback', async (req, res) => {
    const { merchantOrderId } = req.body;

    const transaction = await getTransaction(merchantOrderId);
    if (!transaction) {
        return res.status(400).json({ error: 'Invalid merchantOrderId' });
    }

    console.log(`Test callback for ${merchantOrderId}`);

    // Directly update the transaction status instead of sending HTTP request
    const newStatus = 'success'; // Simulate success
    const resultCode = '00';

    console.log(`Updating status to: ${newStatus}`);

    await updateTransaction(merchantOrderId, {
        status: newStatus,
        resultCode
    });

    console.log(`Transaction ${merchantOrderId} status updated to: ${newStatus}`);

    // Generate callback data for response
    const callbackData = {
        merchantCode: transaction.merchantCode,
        amount: transaction.paymentAmount,
        merchantOrderId,
        productDetail: transaction.productDetails,
        additionalParam: '',
        paymentCode: transaction.paymentMethod,
        resultCode: '00',
        merchantUserId: transaction.email,
        reference: transaction.reference,
        signature: generateSignature(transaction.merchantCode, transaction.paymentAmount, merchantOrderId, DUMMY_API_KEY),
        publisherOrderId: `PUB${Date.now()}`
    };

    res.json({
        status: 'Callback processed successfully',
        callbackData: callbackData
    });
});// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dummy Duitku API running on port ${PORT}`);
});