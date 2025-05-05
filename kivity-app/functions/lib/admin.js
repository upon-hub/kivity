"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminApi = exports.manageCoParentRelationship = exports.updateUserAdminStatus = exports.listAllUsers = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
const cors = require("cors");
// If admin.app() is already initialized elsewhere (in index.ts), don't initialize again
if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();
const corsHandler = cors({ origin: true });
// Helper function to verify admin status
const verifyAdmin = async (uid, adminLevel = 'admin') => {
    try {
        const userDoc = await db.collection('users').doc(uid).get();
        if (!userDoc.exists) {
            return false;
        }
        const userData = userDoc.data();
        if (adminLevel === 'siteAdmin') {
            return (userData === null || userData === void 0 ? void 0 : userData.isSiteAdmin) === true;
        }
        return (userData === null || userData === void 0 ? void 0 : userData.isAdmin) === true || (userData === null || userData === void 0 ? void 0 : userData.isSiteAdmin) === true;
    }
    catch (error) {
        console.error('Error verifying admin status:', error);
        return false;
    }
};
// Function to list all users (admin only)
exports.listAllUsers = functions.https.onCall(async (data, context) => {
    // Check if the user is authenticated
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The function must be called while authenticated.');
    }
    // Verify admin status
    const isAdmin = await verifyAdmin(context.auth.uid);
    if (!isAdmin) {
        throw new functions.https.HttpsError('permission-denied', 'The user does not have admin privileges.');
    }
    try {
        // Pagination parameters
        const limit = data.limit || 50;
        const startAfter = data.startAfter || null;
        // Build query
        let query = db.collection('users').orderBy('createdAt', 'desc').limit(limit);
        if (startAfter) {
            const startAfterDoc = await db.collection('users').doc(startAfter).get();
            if (startAfterDoc.exists) {
                query = query.startAfter(startAfterDoc);
            }
        }
        // Execute query
        const snapshot = await query.get();
        const users = snapshot.docs.map(doc => (Object.assign({ id: doc.id }, doc.data())));
        return {
            users,
            lastDoc: users.length > 0 ? users[users.length - 1].id : null,
            hasMore: users.length === limit
        };
    }
    catch (error) {
        console.error('Error listing users:', error);
        throw new functions.https.HttpsError('internal', 'Error listing users');
    }
});
// Function to update a user's admin status (site admin only)
exports.updateUserAdminStatus = functions.https.onCall(async (data, context) => {
    // Check if the user is authenticated
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The function must be called while authenticated.');
    }
    // Verify site admin status
    const isSiteAdmin = await verifyAdmin(context.auth.uid, 'siteAdmin');
    if (!isSiteAdmin) {
        throw new functions.https.HttpsError('permission-denied', 'Only site administrators can update user admin status.');
    }
    const { userId, isAdmin } = data;
    if (!userId) {
        throw new functions.https.HttpsError('invalid-argument', 'userId is required');
    }
    if (typeof isAdmin !== 'boolean') {
        throw new functions.https.HttpsError('invalid-argument', 'isAdmin must be a boolean');
    }
    try {
        await db.collection('users').doc(userId).update({ isAdmin });
        return { success: true };
    }
    catch (error) {
        console.error('Error updating user admin status:', error);
        throw new functions.https.HttpsError('internal', 'Error updating user admin status');
    }
});
// Function to directly manage co-parent relationships (admin only)
exports.manageCoParentRelationship = functions.https.onCall(async (data, context) => {
    // Check if the user is authenticated
    if (!context.auth) {
        console.error('Authentication required but no auth context found');
        throw new functions.https.HttpsError('unauthenticated', 'The function must be called while authenticated.');
    }
    // Verify admin status
    try {
        const isAdmin = await verifyAdmin(context.auth.uid);
        if (!isAdmin) {
            console.error(`User ${context.auth.uid} attempted to use admin function without admin privileges`);
            throw new functions.https.HttpsError('permission-denied', 'The user does not have admin privileges.');
        }
    }
    catch (error) {
        console.error('Error verifying admin status:', error);
        throw new functions.https.HttpsError('internal', 'Failed to verify admin status');
    }
    // Log the function call for debugging
    console.log('manageCoParentRelationship called with data:', JSON.stringify(data, null, 2));
    const { action, userId, coParentId, coParentEmail, childId } = data;
    if (!userId || !action) {
        console.error('Missing required parameters:', { userId, action });
        throw new functions.https.HttpsError('invalid-argument', 'userId and action are required');
    }
    if (action === 'add' && (!coParentEmail || !childId)) {
        console.error('Missing required parameters for add action:', { coParentEmail, childId });
        throw new functions.https.HttpsError('invalid-argument', 'coParentEmail and childId are required for adding a co-parent');
    }
    if (action === 'remove' && !coParentId && !coParentEmail) {
        console.error('Missing required parameter for remove action: Neither coParentId nor coParentEmail provided');
        throw new functions.https.HttpsError('invalid-argument', 'Either coParentId or coParentEmail is required for removing a co-parent');
    }
    try {
        console.log(`Starting ${action} operation for user ${userId}`);
        // Get user data
        const userRef = db.collection('users').doc(userId);
        const userDoc = await userRef.get();
        if (!userDoc.exists) {
            console.error('User not found:', userId);
            throw new functions.https.HttpsError('not-found', 'User not found');
        }
        const userData = userDoc.data();
        console.log(`Found user: ${userId}, email: ${userData.email}`);
        // Handle add operation
        if (action === 'add') {
            return await handleAddCoParent(userId, userData, coParentEmail, childId);
        }
        // Handle remove operation
        else if (action === 'remove') {
            // If coParentId is not provided but coParentEmail is, try to find the coParentId
            let actualCoParentId = coParentId;
            if (!actualCoParentId && coParentEmail) {
                console.log(`Looking up coParentId by email: ${coParentEmail}`);
                const coParentQuery = await db.collection('users')
                    .where('email', '==', coParentEmail)
                    .limit(1)
                    .get();
                if (coParentQuery.empty) {
                    console.error('Co-parent not found by email:', coParentEmail);
                    throw new functions.https.HttpsError('not-found', 'Co-parent user not found');
                }
                actualCoParentId = coParentQuery.docs[0].id;
                console.log(`Found coParentId: ${actualCoParentId} for email: ${coParentEmail}`);
            }
            if (!actualCoParentId) {
                console.error('Failed to determine coParentId for removal');
                throw new functions.https.HttpsError('invalid-argument', 'Could not determine co-parent ID for removal');
            }
            return await handleRemoveCoParent(userId, userData, actualCoParentId);
        }
        else {
            console.error('Invalid action:', action);
            throw new functions.https.HttpsError('invalid-argument', `Invalid action: ${action}. Must be "add" or "remove"`);
        }
    }
    catch (error) {
        console.error('Error in manageCoParentRelationship:', error);
        // Enhanced error handling to provide more context
        const errorMessage = error instanceof functions.https.HttpsError
            ? error.message
            : error.message || 'An unknown error occurred';
        throw new functions.https.HttpsError('internal', `Error managing co-parent relationship: ${errorMessage}`, { originalError: error.toString() });
    }
});
// Helper function to handle adding a co-parent
async function handleAddCoParent(userId, userData, coParentEmail, childId) {
    try {
        console.log(`Adding co-parent relationship. User: ${userId}, Co-parent email: ${coParentEmail}, Child: ${childId}`);
        // Find co-parent by email
        const coParentQuery = await db.collection('users')
            .where('email', '==', coParentEmail)
            .limit(1)
            .get();
        if (coParentQuery.empty) {
            console.error('Co-parent not found:', coParentEmail);
            throw new functions.https.HttpsError('not-found', 'Co-parent user not found');
        }
        const coParentDoc = coParentQuery.docs[0];
        const coParentUserId = coParentDoc.id;
        const coParentData = coParentDoc.data();
        console.log(`Found co-parent: ${coParentUserId}, email: ${coParentData.email}`);
        // Get child data
        const childDoc = await db.collection('children').doc(childId).get();
        if (!childDoc.exists) {
            console.error('Child not found:', childId);
            throw new functions.https.HttpsError('not-found', 'Child not found');
        }
        const childData = childDoc.data();
        console.log(`Found child: ${childId}, name: ${childData.name}`);
        // Create entry for user
        const now = new Date().toISOString();
        const coParentEntry = {
            userId: coParentUserId,
            email: coParentEmail,
            name: `${coParentData.firstName || ''} ${coParentData.lastName || ''}`.trim() || 'Co-parent',
            sharedChildren: [childId],
            since: now
        };
        // Create entry for co-parent
        const userEntry = {
            userId: userId,
            email: userData.email,
            name: `${userData.firstName || ''} ${userData.lastName || ''}`.trim() || 'Parent',
            sharedChildren: [childId],
            since: now
        };
        // Begin a batch operation
        const batch = db.batch();
        // Update user's co-parents list
        const userRef = db.collection('users').doc(userId);
        let userCoParents = userData.coParents || [];
        const existingUserIndex = userCoParents.findIndex((cp) => cp.userId === coParentUserId);
        if (existingUserIndex !== -1) {
            userCoParents.splice(existingUserIndex, 1);
        }
        userCoParents.push(coParentEntry);
        batch.update(userRef, { coParents: userCoParents });
        // Update co-parent's co-parents list
        const coParentRef = db.collection('users').doc(coParentUserId);
        const coParentProfileDoc = await coParentRef.get();
        if (coParentProfileDoc.exists) {
            const coParentProfile = coParentProfileDoc.data();
            let coParentCoParents = coParentProfile.coParents || [];
            const existingCoParentIndex = coParentCoParents.findIndex((cp) => cp.userId === userId);
            if (existingCoParentIndex !== -1) {
                coParentCoParents.splice(existingCoParentIndex, 1);
            }
            coParentCoParents.push(userEntry);
            batch.update(coParentRef, { coParents: coParentCoParents });
        }
        // Create a record in coParentInvitations
        const invitationRef = db.collection('coParentInvitations').doc();
        batch.set(invitationRef, {
            senderId: userId,
            senderEmail: userData.email,
            senderName: `${userData.firstName || ''} ${userData.lastName || ''}`.trim(),
            recipientEmail: coParentEmail,
            childId: childId,
            childName: childData.name,
            status: 'accepted',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
        // Commit the batch
        console.log('Committing batch operation...');
        await batch.commit();
        console.log('Co-parent relationship added successfully');
        return { success: true, message: 'Co-parent relationship added successfully' };
    }
    catch (error) {
        console.error('Error adding co-parent:', error);
        throw error;
    }
}
// Helper function to handle removing a co-parent
async function handleRemoveCoParent(userId, userData, coParentId) {
    var _a;
    try {
        console.log(`Removing co-parent relationship. User: ${userId}, Co-parent ID: ${coParentId}`);
        // First, remove from the main user
        const userRef = db.collection('users').doc(userId);
        let userCoParents = userData.coParents || [];
        const coParentEntry = userCoParents.find((cp) => cp.userId === coParentId);
        if (!coParentEntry) {
            console.warn(`Co-parent relationship with ID ${coParentId} not found in user ${userId}'s profile`);
            return { success: true, message: 'Co-parent was already removed from your profile' };
        }
        // Store the email for invitations update
        const coParentEmail = coParentEntry.email;
        userCoParents = userCoParents.filter((cp) => cp.userId !== coParentId);
        console.log(`Removing co-parent from user's profile. Previous count: ${(_a = userData.coParents) === null || _a === void 0 ? void 0 : _a.length}, New count: ${userCoParents.length}`);
        await userRef.update({ coParents: userCoParents });
        // Then, try to remove from the co-parent's profile
        try {
            console.log(`Attempting to update co-parent's profile: ${coParentId}`);
            const coParentRef = db.collection('users').doc(coParentId);
            const coParentDoc = await coParentRef.get();
            if (coParentDoc.exists) {
                const coParentData = coParentDoc.data();
                const coParentCoParents = coParentData.coParents || [];
                const userEntry = coParentCoParents.find((cp) => cp.userId === userId);
                if (userEntry) {
                    const updatedCoParents = coParentCoParents.filter((cp) => cp.userId !== userId);
                    console.log(`Removing user from co-parent's profile. Previous count: ${coParentCoParents.length}, New count: ${updatedCoParents.length}`);
                    await coParentRef.update({ coParents: updatedCoParents });
                }
            }
        }
        catch (error) {
            console.warn('Could not update co-parent document:', error);
            // Continue even if this fails
        }
        // Update any related invitations
        try {
            console.log(`Updating invitation statuses for sender: ${userId}, recipient: ${coParentEmail}`);
            const invitationsQuery = await db.collection('coParentInvitations')
                .where('senderId', '==', userId)
                .where('recipientEmail', '==', coParentEmail)
                .get();
            if (!invitationsQuery.empty) {
                console.log(`Found ${invitationsQuery.size} invitations to update`);
                const batch = db.batch();
                invitationsQuery.docs.forEach(doc => {
                    batch.update(doc.ref, {
                        status: 'removed',
                        updatedAt: admin.firestore.FieldValue.serverTimestamp()
                    });
                });
                await batch.commit();
                console.log('Invitation statuses updated to "removed"');
            }
        }
        catch (error) {
            console.warn('Could not update invitations:', error);
            // Continue even if this fails
        }
        console.log('Co-parent relationship removed successfully');
        return { success: true, message: 'Co-parent relationship removed successfully' };
    }
    catch (error) {
        console.error('Error removing co-parent:', error);
        throw error;
    }
}
// REST API for admin operations (alternative to callable functions)
exports.adminApi = functions.https.onRequest((request, response) => {
    return corsHandler(request, response, async () => {
        try {
            // Extract the authorization token
            const authHeader = request.headers.authorization;
            if (!(authHeader === null || authHeader === void 0 ? void 0 : authHeader.startsWith('Bearer '))) {
                response.status(401).json({ error: 'Unauthorized' });
                return;
            }
            const idToken = authHeader.split('Bearer ')[1];
            // Verify the token
            let decodedToken;
            try {
                decodedToken = await admin.auth().verifyIdToken(idToken);
            }
            catch (error) {
                response.status(401).json({ error: 'Invalid token' });
                return;
            }
            // Check admin status
            const isAdmin = await verifyAdmin(decodedToken.uid);
            if (!isAdmin) {
                response.status(403).json({ error: 'Forbidden - Admin privileges required' });
                return;
            }
            // Route the request based on the path
            const path = request.path.split('/').filter(Boolean);
            // Admin operations API
            if (path[0] === 'users') {
                if (request.method === 'GET') {
                    // List users
                    const limit = parseInt(request.query.limit) || 50;
                    const startAfter = request.query.startAfter;
                    let query = db.collection('users').orderBy('createdAt', 'desc').limit(limit);
                    if (startAfter) {
                        const startAfterDoc = await db.collection('users').doc(startAfter).get();
                        if (startAfterDoc.exists) {
                            query = query.startAfter(startAfterDoc);
                        }
                    }
                    const snapshot = await query.get();
                    const users = snapshot.docs.map(doc => (Object.assign({ id: doc.id }, doc.data())));
                    response.status(200).json({
                        users,
                        lastDoc: users.length > 0 ? users[users.length - 1].id : null,
                        hasMore: users.length === limit
                    });
                    return;
                }
                else if (path[1] && request.method === 'GET') {
                    // Get specific user
                    const userId = path[1];
                    const userDoc = await db.collection('users').doc(userId).get();
                    if (!userDoc.exists) {
                        response.status(404).json({ error: 'User not found' });
                        return;
                    }
                    response.status(200).json(Object.assign({ id: userDoc.id }, userDoc.data()));
                    return;
                }
                else if (path[1] && request.method === 'PATCH') {
                    // Update user (admin only)
                    const userId = path[1];
                    const updates = request.body;
                    // Validate updates - only allow specific fields to be updated
                    const allowedFields = ['isAdmin', 'isPremium', 'firstName', 'lastName', 'email'];
                    const invalidFields = Object.keys(updates).filter(field => !allowedFields.includes(field));
                    if (invalidFields.length > 0) {
                        response.status(400).json({ error: `Invalid fields: ${invalidFields.join(', ')}` });
                        return;
                    }
                    try {
                        await db.collection('users').doc(userId).update(updates);
                        response.status(200).json({ success: true });
                    }
                    catch (error) {
                        response.status(500).json({ error: 'Failed to update user' });
                    }
                    return;
                }
            }
            // If no route matched
            response.status(404).json({ error: 'Not found' });
        }
        catch (error) {
            console.error('Error in admin API:', error);
            response.status(500).json({ error: 'Internal server error' });
        }
    });
});
//# sourceMappingURL=admin.js.map