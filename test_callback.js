const fetch = require('node-fetch');

async function testCallback() {
    const callbackData = {
        merchantCode: "DUMMY",
        amount: 10000,
        merchantOrderId: "001",
        productDetail: "Test Pembayaran Produk",
        additionalParam: "",
        paymentCode: "VA",
        resultCode: "00",
        merchantUserId: "test@example.com",
        reference: "REF1759043200198",
        signature: "b887cba8a6315b7be04bb5ef00280af8",
        publisherOrderId: "PUB1759043216989"
    };

    try {
        const response = await fetch('http://localhost:3001/api/callback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(callbackData)
        });
        const result = await response.text();
        console.log('Callback response:', result);
    } catch (error) {
        console.error('Error:', error);
    }
}

testCallback();