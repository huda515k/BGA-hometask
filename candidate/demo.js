const http = require('http');

async function request(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve(data);
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runDemo() {
  console.log('--- Starting Blockchain Demo ---');

  // 1. Get Miner Wallet
  const wallet = await request('/wallet');
  console.log('Miner Address:', wallet.address);

  // 2. Check initial balance
  let balance = await request(`/balance?address=${wallet.address}`);
  console.log('Initial Balance:', balance.balance);

  // 3. Mine a block to get initial reward
  console.log('Mining first block...');
  await request('/mine', 'POST');
  balance = await request(`/balance?address=${wallet.address}`);
  console.log('Balance after mining:', balance.balance);

  // 4. Create a transaction
  const recipient = 'recipient-addr-123';
  console.log(`Sending 10 to ${recipient}...`);
  await request('/transactions', 'POST', {
    recipient,
    amount: 10
  });

  // 5. Check mempool
  const mempool = await request('/mempool');
  console.log('Mempool size:', mempool.length);

  // 6. Mine second block to confirm transaction
  console.log('Mining second block...');
  await request('/mine', 'POST');

  // 7. Check final balances
  const minerBalance = await request(`/balance?address=${wallet.address}`);
  const recipientBalance = await request(`/balance?address=${recipient}`);
  
  console.log('Final Miner Balance:', minerBalance.balance);
  console.log('Final Recipient Balance:', recipientBalance.balance);

  console.log('--- Demo Completed Successfully ---');
}

runDemo().catch(console.error);
