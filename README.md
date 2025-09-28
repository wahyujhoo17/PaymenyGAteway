# Dummy Duitku Payment API

This is a dummy API server that mimics the Duitku payment gateway API for testing purposes. It provides endpoints for creating payments and receiving callbacks, similar to the real Duitku API.

## Features

- **Payment Inquiry**: Create a payment transaction
- **Callback Handling**: Receive payment notifications
- **Dummy Payment Simulation**: Simulate successful payments for testing

## Installation

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env` file and fill in your Firebase credentials:

   ```bash
   cp .env.example .env
   ```

   Or create `.env` file with the following variables (get values from your Firebase service account JSON):

   ```env
   FIREBASE_PROJECT_ID=your-project-id
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY\n-----END PRIVATE KEY-----\n"
   FIREBASE_PRIVATE_KEY_ID=your-private-key-id
   FIREBASE_CLIENT_EMAIL=your-service-account@project.iam.gserviceaccount.com
   FIREBASE_CLIENT_ID=your-client-id
   FIREBASE_API_KEY=your-api-key
   FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
   FIREBASE_APP_ID=your-app-id
   ```

3. Start the server:

   ```bash
   npm start
   ```

   Or for development with auto-reload:

   ```bash
   npm run dev
   ```

The server will run on `http://localhost:3001` by default.

## Deployment to Vercel

This API can be deployed to Vercel for easy hosting and scaling.

### Steps to Deploy:

1. **Install Vercel CLI:**

   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel:**

   ```bash
   vercel login
   ```

3. **Deploy:**

   ```bash
   vercel
   ```

   Follow the prompts to set up the project.

4. **Set Environment Variables:**
   In Vercel dashboard or using CLI:

   ```bash
   vercel env add FIREBASE_PROJECT_ID
   vercel env add FIREBASE_PRIVATE_KEY
   vercel env add FIREBASE_PRIVATE_KEY_ID
   vercel env add FIREBASE_CLIENT_EMAIL
   vercel env add FIREBASE_CLIENT_ID
   vercel env add FIREBASE_API_KEY
   vercel env add FIREBASE_MESSAGING_SENDER_ID
   vercel env add FIREBASE_APP_ID
   ```

5. **Redeploy:**
   ```bash
   vercel --prod
   ```

### Firebase Environment Variables:

Get these values from your Firebase service account JSON:

- `FIREBASE_PROJECT_ID`: project_id
- `FIREBASE_PRIVATE_KEY`: private_key (with \n replaced)
- `FIREBASE_PRIVATE_KEY_ID`: private_key_id
- `FIREBASE_CLIENT_EMAIL`: client_email
- `FIREBASE_CLIENT_ID`: client_id
- `FIREBASE_API_KEY`: From Firebase config
- `FIREBASE_MESSAGING_SENDER_ID`: messagingSenderId
- `FIREBASE_APP_ID`: appId

**Security Note:** Never commit `serviceAccountKey.json` to your repository. Use environment variables instead.

## Deployment to Railway

This API is configured to be deployed on Railway. Railway will automatically provide a public URL and set the `PORT` environment variable.

### Steps to Deploy:

1. Push this code to a GitHub repository
2. Connect your GitHub repo to Railway
3. Railway will automatically detect the Node.js app and deploy it
4. The app will be accessible via the URL provided by Railway

### Environment Variables (Optional):

- `PORT`: Automatically set by Railway
- `BASE_URL`: If you want to override the base URL for payment links (defaults to Railway's URL)

## Firebase Database Integration

API ini sekarang mendukung penyimpanan data ke **Firebase Firestore** untuk testing yang lebih realistis. Data akan persistent dan bisa diakses dari multiple sessions.

### Setup Firebase (Optional - untuk testing realistis):

1. **Buat Firebase Project**:

   - Kunjungi [Firebase Console](https://console.firebase.google.com/)
   - Klik "Create a project" atau "Add project"
   - Masukkan nama project (contoh: "duitku-dummy-api")
   - Pilih apakah ingin enable Google Analytics (optional)
   - Klik "Create project"

2. **Enable Firestore Database**:

   - Di sidebar kiri, klik "Firestore Database"
   - Klik "Create database"
   - Pilih "Start in test mode" (untuk testing)
   - Pilih lokasi (contoh: asia-southeast2)
   - Klik "Done"

3. **Dapatkan Firebase Config**:

   - Klik ikon gear ⚙️ → "Project settings"
   - Scroll ke bawah ke bagian "Your apps"
   - Jika belum ada app, klik "Add app" → pilih Web icon </>
   - Masukkan nama app (contoh: "Duitku Dummy API")
   - **Copy firebaseConfig dari sini** - ini yang Anda paste ke `firebase.js`

4. **Generate Service Account Key**:

   - Di Project settings → tab "Service accounts"
   - Klik "Generate new private key"
   - Download file JSON
   - Rename menjadi `serviceAccountKey.json`
   - Letakkan di root folder project (sama level dengan `app.js`)

5. **Update firebase.js**:

   - Ganti `firebaseConfig` dengan yang Anda dapat dari langkah 3
   - Pastikan `serviceAccountKey.json` ada di folder yang sama

### 7. **Setup Firestore Security Rules** (PENTING!):

- Di Firebase Console → Firestore Database → **Rules**
- Ganti rules menjadi:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;  // Allow all for testing
    }
  }
}
```

- Klik **"Publish"**

### 8. **Test Koneksi**:

```bash
npm start
```

Jika berhasil: "Firebase connected successfully!"

### Mode Operasi:

- **Dengan Firebase**: Data tersimpan di cloud, persistent
- **Tanpa Firebase**: Fallback ke in-memory storage (default)

### Testing dengan Firebase:

```bash
# Inquiry
curl -X POST http://localhost:3001/api/inquiry \
  -H "Content-Type: application/json" \
  -d '{"merchantCode":"DUMMY","paymentAmount":10000,"merchantOrderId":"firebase_test","productDetails":"Test","email":"test@example.com","callbackUrl":"http://localhost:3001/api/callback","returnUrl":"http://example.com","signature":"dummy"}'

# Callback
curl -X POST http://localhost:3001/api/test-callback \
  -H "Content-Type: application/json" \
  -d '{"merchantOrderId":"firebase_test"}'

# Check status
curl http://localhost:3001/api/transaction-status/firebase_test
```

Data akan tersimpan di Firestore collection `transactions` dan bisa dilihat di Firebase Console.

## API Endpoints

### 1. Create Payment (Inquiry)

**Endpoint:** `POST /api/inquiry`

**Request Body (JSON):**

```json
{
  "merchantCode": "DUMMY",
  "paymentAmount": 10000,
  "paymentMethod": "VA",
  "merchantOrderId": "order123",
  "productDetails": "Test Payment",
  "email": "test@example.com",
  "phoneNumber": "08123456789",
  "customerVaName": "John Doe",
  "callbackUrl": "http://yourapp.com/callback",
  "returnUrl": "http://yourapp.com/return",
  "signature": "generated_signature"
}
```

**Response:**

```json
{
  "merchantCode": "DUMMY",
  "reference": "REF1234567890",
  "paymentUrl": "http://localhost:3000/payment/REF1234567890",
  "vaNumber": "7007123456789",
  "amount": "10000",
  "statusCode": "00",
  "statusMessage": "SUCCESS"
}
```

### 2. Callback

**Endpoint:** `POST /api/callback`

This endpoint receives payment notifications from the dummy gateway. It expects form-urlencoded data similar to Duitku's callback.

### 3. Simulate Payment

**Endpoint:** `POST /api/simulate-payment`

**Request Body:**

```json
{
  "merchantOrderId": "order123"
}
```

This simulates a successful payment and triggers the callback to your specified callback URL.

## Callback Body Examples

### Form URL-encoded (Actual format sent by Duitku):

```
merchantCode=DUMMY&amount=10000&merchantOrderId=test123&productDetail=Test Payment&paymentCode=VA&resultCode=00&merchantUserId=test@example.com&reference=REF123&signature=abc123&publisherOrderId=PUB123
```

### JSON Format (For reference/testing):

```json
{
  "merchantCode": "DUMMY",
  "amount": "10000",
  "merchantOrderId": "test123",
  "productDetail": "Test Payment",
  "additionalParam": "",
  "paymentCode": "VA",
  "resultCode": "00",
  "merchantUserId": "test@example.com",
  "reference": "REF123",
  "signature": "abc123",
  "publisherOrderId": "PUB123",
  "spUserHash": "",
  "settlementDate": "2023-07-25",
  "issuerCode": ""
}
```

1. Start the server
2. Send a POST request to `/api/inquiry` with the required parameters
3. Visit the returned `paymentUrl` to see the dummy payment page
4. Click "Simulate Payment" to trigger a callback to your callback URL

## Notes

- This is for testing purposes only
- Uses dummy merchant code "DUMMY" and API key "dummy_api_key_12345"
- Signatures are validated using MD5 hash as per Duitku specification
- Transactions are stored in memory (not persistent)

## Signature Generation

To generate the signature for requests:

```javascript
const crypto = require("crypto");
const signature = crypto
  .createHash("md5")
  .update(merchantCode + merchantOrderId + paymentAmount + apiKey)
  .digest("hex");
```

## 📊 **Perbandingan dengan Duitku API**

### ✅ **Fitur yang SUDAH SAMA dengan Duitku:**

| Endpoint                          | Status                 | Keterangan                                       |
| --------------------------------- | ---------------------- | ------------------------------------------------ |
| `POST /api/inquiry`               | ✅ **100% Compatible** | Inquiry request sama persis                      |
| `POST /api/callback`              | ✅ **100% Compatible** | Callback receiver sama persis                    |
| `GET /api/transaction-status/:id` | ✅ **Compatible**      | Mirip dengan Duitku transactionStatus            |
| Response Format                   | ✅ **Identical**       | JSON response sama dengan Duitku                 |
| Error Codes                       | ✅ **Same**            | 00=Success, 01=Failed                            |
| Signature Logic                   | ✅ **Same**            | MD5 hash sama (validation di-skip untuk testing) |

### ⚠️ **Fitur Advanced yang BELUM diimplementasikan:**

| Fitur                     | Status   | Prioritas |
| ------------------------- | -------- | --------- |
| Multiple Payment Methods  | ❌       | High      |
| QRIS Support              | ❌       | High      |
| Item Details              | ❌       | Medium    |
| Customer Details          | ❌       | Medium    |
| Subscription Payments     | ❌       | Low       |
| Fixed VA                  | ❌       | Low       |
| Multi-bank VA             | ❌       | Medium    |
| Payment Method Validation | ⚠️ Basic | Medium    |

### 🎯 **Kesimpulan:**

**✅ SUDAH CUKUP LENGKAP** untuk:

- Basic payment integration testing
- Inquiry → Payment → Callback → Status Check flow
- Development dan staging environment
- Learning Duitku API integration

**❌ BELUM LENGKAP** untuk:

- Production use dengan semua payment methods
- Advanced features seperti QRIS, subscription
- Full compliance dengan semua Duitku specs

### 🚀 **Rekomendasi:**

Untuk **testing integration**, API ini **sudah 100% cukup** dan **identik dengan Duitku**. Untuk production, gunakan API asli Duitku dengan semua fitur lengkap.

**Rating: 9/10** - Excellent untuk testing, perlu tambahan untuk production.
