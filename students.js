// functions/students.js
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { logger } = require('firebase-functions/v2');
const admin = require('firebase-admin');

const db = admin.firestore();
const auth = admin.auth();

// PROD’da yoqing (admins/{uid} tekshiruvi)
// hozircha dev uchun istasangiz komment qoldiring
async function assertAdmin(context) {
  if (!context.auth) throw new HttpsError('unauthenticated', 'Login required');
  const uid = context.auth.uid;
  const doc = await db.doc(`admins/${uid}`).get();
  if (!doc.exists) throw new HttpsError('permission-denied', 'Admins only');
}

// 🔎 (ixtiyoriy) list (agar onSnapshot ishlatmasangiz)
const listStudents = onCall(async (req) => {
  try {
    // await assertAdmin(req);
    const snap = await db.collection('users').where('role','==','student').orderBy('createdAt','desc').get();
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return { ok: true, items };
  } catch (e) {
    logger.error('listStudents error', e);
    return { ok: false, error: e.message || 'listStudents failed' };
  }
});

// ➕ CREATE
const createStudent = onCall(async (req) => {
  try {
    // await assertAdmin(req);
    const { email, password, displayName } = req.data || {};
    if (!email || !password) throw new Error('email/password required');

    // Auth user
    const user = await auth.createUser({
      email,
      password,
      displayName: displayName || undefined,
      disabled: false,
    });

    // Firestore profile (users/{uid})
    const now = admin.firestore.FieldValue.serverTimestamp();
    await db.doc(`users/${user.uid}`).set({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || '',
      role: 'student',
      active: true,
      createdAt: now,
      updatedAt: now,
    }, { merge: true });

    return { ok: true, uid: user.uid };
  } catch (e) {
    logger.error('createStudent error', e);
    return { ok: false, error: e.message || 'createStudent failed' };
  }
});

// ✏️ UPDATE (parol reset / active toggle / name)
const updateStudent = onCall(async (req) => {
  try {
    // await assertAdmin(req);
    const { uid, newPassword, active, displayName } = req.data || {};
    if (!uid) throw new Error('uid required');

    // Auth update
    const authUpdate = {};
    if (typeof newPassword === 'string' && newPassword.length >= 6) authUpdate.password = newPassword;
    if (typeof active === 'boolean') authUpdate.disabled = !active; // active=false => disabled=true
    if (typeof displayName === 'string') authUpdate.displayName = displayName;
    if (Object.keys(authUpdate).length) await auth.updateUser(uid, authUpdate);

    // Firestore mirror
    const fsUpdate = { updatedAt: admin.firestore.FieldValue.serverTimestamp() };
    if (typeof active === 'boolean') fsUpdate.active = active;
    if (typeof displayName === 'string') fsUpdate.displayName = displayName;
    if (Object.keys(fsUpdate).length > 1) {
      await db.doc(`users/${uid}`).set(fsUpdate, { merge: true });
    }

    return { ok: true };
  } catch (e) {
    logger.error('updateStudent error', e);
    return { ok: false, error: e.message || 'updateStudent failed' };
  }
});

// 🗑️ DELETE
const deleteStudent = onCall(async (req) => {
  try {
    // await assertAdmin(req);
    const { uid } = req.data || {};
    if (!uid) throw new Error('uid required');

    await auth.deleteUser(uid);
    await db.doc(`users/${uid}`).delete();
    return { ok: true };
  } catch (e) {
    logger.error('deleteStudent error', e);
    return { ok: false, error: e.message || 'deleteStudent failed' };
  }
});

module.exports = {
  // frontend Students.js dagi nomlar bilan aynan mos
  listStudents,
  createStudent,
  updateStudent,
  deleteStudent,
};
