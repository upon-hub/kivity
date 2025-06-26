// Database permission test script
const refreshAuthToken = async () => {
  // You need to run this script in your browser console after logging in
  try {
    // Get current user
    const user = firebase.auth().currentUser;
    if (!user) {
      console.error('No user logged in. Please log in first.');
      return false;
    }

    // Force token refresh
    console.log('Refreshing token for user:', user.email);
    const token = await user.getIdToken(true);
    console.log('Token refreshed successfully, length:', token.length);
    return true;
  } catch (error) {
    console.error('Failed to refresh token:', error);
    return false;
  }
};

// Test database write permission
const testDatabaseWrite = async () => {
  try {
    const user = firebase.auth().currentUser;
    if (!user) {
      console.error('No user logged in. Please log in first.');
      return;
    }

    // Create test data
    const testData = {
      name: 'TEST_PERMISSION_CHECK',
      userId: user.uid,
      timestamp: new Date().toISOString()
    };

    // Attempt write to users collection
    console.log('Testing write to users collection...');
    await firebase.firestore().collection('users').doc(user.uid).update({
      lastPermissionTest: new Date().toISOString()
    });
    console.log('✅ Successfully wrote to users collection');

    // Attempt write to children collection
    console.log('Testing write to children collection...');
    const testChildRef = await firebase.firestore().collection('children').add({
      ...testData,
      parentId: user.uid
    });
    console.log('✅ Successfully wrote to children collection, ID:', testChildRef.id);
    
    // Clean up test document
    await testChildRef.delete();
    console.log('✅ Successfully deleted test document');
    
    console.log('All permission tests passed! Your database access is working correctly.');
  } catch (error) {
    console.error('❌ Database permission test failed:', error);
  }
};

// Instructions for use
console.log(`
=== PERMISSION TEST SCRIPT ===
To use this script:
1. Log in to your application
2. Open browser console (F12 or right-click > Inspect > Console)
3. Copy and paste this entire script
4. Run the following commands:
   - refreshAuthToken() - to refresh your authentication token
   - testDatabaseWrite() - to test database write permissions

If you see any errors, they will indicate what permission issues exist.
`); 