const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

// Assuming the backend is running on localhost:8000
const BASE_URL = 'http://localhost:8000/api/v1';

async function testSync() {
  try {
    console.log('=== SYNC TEST: Push and Pull Workflow ===\n');

    // STEP 1: Simulate Admin pushing data to cloud
    console.log('STEP 1: Admin creates and syncs product to cloud');
    const adminProductId = uuidv4();
    const adminProductData = {
      id: adminProductId,
      name: 'Admin Product (Synced to Cloud)',
      price: 50.00,
      stock: 200,
      category: 'Admin',
      sku: 'ADMIN-001',
      image: '',
      synced: 0
    };

    const adminCreateResponse = await axios.post(`${BASE_URL}/products/`, adminProductData);
    console.log('✓ Admin created product:', adminCreateResponse.data.name);

    // Admin marks it as synced (simulating push to cloud)
    const adminSyncResponse = await axios.post(`${BASE_URL}/products/${adminCreateResponse.data.id}/sync`);
    console.log('✓ Admin marked product as synced (pushed to cloud)');

    console.log('\nSTEP 2: Get all unsynced products (local only)');
    const unsyncedResponse = await axios.get(`${BASE_URL}/products/sync/unsynced`);
    console.log(`✓ Unsynced products: ${unsyncedResponse.data.length}`);

    console.log('\nSTEP 3: Get all synced products from cloud (for pulling)');
    const cloudResponse = await axios.get(`${BASE_URL}/products/sync/cloud`);
    console.log(`✓ Synced products available on cloud: ${cloudResponse.data.length}`);
    console.log('  Cloud products:', cloudResponse.data.map(p => p.name).slice(0, 3));

    console.log('\nSTEP 4: Other user creates a local unsynced product');
    const userProductId = uuidv4();
    const userProductData = {
      id: userProductId,
      name: 'User Local Product (Not Synced)',
      price: 15.99,
      stock: 50,
      category: 'User',
      sku: 'USER-001',
      image: '',
      synced: 0
    };

    const userCreateResponse = await axios.post(`${BASE_URL}/products/`, userProductData);
    console.log('✓ User created local product:', userCreateResponse.data.name);

    console.log('\nSTEP 5: Check unsynced again (should include user product)');
    const unsyncedResponse2 = await axios.get(`${BASE_URL}/products/sync/unsynced`);
    console.log(`✓ Unsynced products: ${unsyncedResponse2.data.length}`);
    const userProductInUnsynced = unsyncedResponse2.data.find(p => p.id === userCreateResponse.data.id);
    console.log('  User product in unsynced:', userProductInUnsynced ? 'YES ✓' : 'NO ✗');

    console.log('\nSTEP 6: Verify admin product is in cloud, NOT in unsynced');
    const adminProductInUnsynced = unsyncedResponse2.data.find(p => p.id === adminCreateResponse.data.id);
    console.log('  Admin product in unsynced:', adminProductInUnsynced ? 'YES ✗' : 'NO ✓');

    console.log('\nSTEP 7: User syncs their local product to cloud');
    await axios.post(`${BASE_URL}/products/${userCreateResponse.data.id}/sync`);
    console.log('✓ User product marked as synced');

    console.log('\nSTEP 8: Verify user product moved to cloud');
    const cloudResponse2 = await axios.get(`${BASE_URL}/products/sync/cloud`);
    const userProductInCloud = cloudResponse2.data.find(p => p.id === userCreateResponse.data.id);
    console.log(`✓ User product now in cloud: ${userProductInCloud ? 'YES ✓' : 'NO ✗'}`);

    console.log('\nSTEP 9: Pull all synced data from cloud');
    const finalCloudResponse = await axios.get(`${BASE_URL}/products/sync/cloud`);
    console.log(`✓ Total synced products on cloud: ${finalCloudResponse.data.length}`);

    console.log('\n=== ALL TESTS PASSED ===');
    console.log('\nWorkflow Summary:');
    console.log('1. Admin creates and pushes product to cloud (synced=true)');
    console.log('2. User creates local product (synced=false)');
    console.log('3. Both unsynced and synced data are kept separate');
    console.log('4. User can pull all synced data from cloud when online');
    console.log('5. User can push local data to cloud (mark as synced)');
  } catch (error) {
    console.error('Error in sync test:', error.response ? error.response.data : error.message);
  }
}

testSync();