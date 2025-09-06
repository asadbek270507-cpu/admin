// functions/index.js
// Runtime: nodejs22 (firebase.json)
// Firebase Functions v2 (onCall) + Admin SDK

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { setGlobalOptions, logger } = require('firebase-functions/v2');
const admin = require('firebase-admin');

setGlobalOptions({ region: 'us-central1', maxInstances: 10 });
if (!admin.apps.length) admin.initializeApp();

const db = admin.firestore();
const auth = admin.auth();

// Toggle: admin tekshiruvini majburan yoqish/yopish
const ENFORCE_ADMIN = true;
async function assertAdmin(context) {
  if (!ENFORCE_ADMIN) return true;
  if (!context.auth) throw new HttpsError('unauthenticated', 'Login required');
  const uid = context.auth.uid;
  const snap = await db.doc(`admins/${uid}`).get();
  if (!snap.exists) throw new HttpsError('permission-denied', 'Admins only');
  return true;
}

/* ===================== TEACHERS ===================== */

exports.listTeachers = onCall(async (req) => {
  await assertAdmin(req);
  try {
    const snap = await db.collection('teachers').orderBy('createdAt', 'desc').get();
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return { ok: true, items };
  } catch (e) {
    logger.error('listTeachers', e);
    return { ok: false, error: e.message || 'listTeachers failed' };
  }
});

exports.createTeacherAccount = onCall(async (req) => {
  await assertAdmin(req);
  try {
    const { email, password, displayName } = req.data || {};
    if (!email || !password) throw new HttpsError('invalid-argument', 'email/password required');

    const user = await auth.createUser({
      email,
      password,
      displayName: displayName || undefined,
      disabled: false,
    });

    const now = admin.firestore.FieldValue.serverTimestamp();
    await db.collection('teachers').doc(user.uid).set({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || '',
      active: true,
      createdAt: now,
      updatedAt: now,
    }, { merge: true });

    return { ok: true, uid: user.uid };
  } catch (e) {
    logger.error('createTeacherAccount', e);
    return { ok: false, error: e.message || 'createTeacherAccount failed' };
  }
});

exports.resetTeacherPassword = onCall(async (req) => {
  await assertAdmin(req);
  try {
    const { uid, newPassword } = req.data || {};
    if (!uid || !newPassword) throw new HttpsError('invalid-argument', 'uid/newPassword required');

    await auth.updateUser(uid, { password: newPassword });
    await db.collection('teachers').doc(uid).set({
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

    return { ok: true };
  } catch (e) {
    logger.error('resetTeacherPassword', e);
    return { ok: false, error: e.message || 'resetTeacherPassword failed' };
  }
});

exports.setTeacherStatus = onCall(async (req) => {
  await assertAdmin(req);
  try {
    const { uid, active } = req.data || {};
    if (!uid || typeof active !== 'boolean') throw new HttpsError('invalid-argument', 'uid/active required');

    await auth.updateUser(uid, { disabled: !active });
    await db.collection('teachers').doc(uid).set({
      active,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

    return { ok: true };
  } catch (e) {
    logger.error('setTeacherStatus', e);
    return { ok: false, error: e.message || 'setTeacherStatus failed' };
  }
});

exports.deleteTeacherAccount = onCall(async (req) => {
  await assertAdmin(req);
  try {
    const { uid } = req.data || {};
    if (!uid) throw new HttpsError('invalid-argument', 'uid required');

    await auth.deleteUser(uid);
    await db.collection('teachers').doc(uid).delete();

    return { ok: true };
  } catch (e) {
    logger.error('deleteTeacherAccount', e);
    return { ok: false, error: e.message || 'deleteTeacherAccount failed' };
  }
});

/* ===================== STUDENTS ===================== */
/* Frontend Students.js: createStudent / updateStudent / deleteStudent */

exports.listStudents = onCall(async (req) => {
  await assertAdmin(req);
  try {
    // Sizning UI users kolleksiyasidan o'qiydi (role == 'student')
    const snap = await db.collection('users')
      .where('role', '==', 'student')
      .orderBy('createdAt', 'desc')
      .get();

    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return { ok: true, items };
  } catch (e) {
    logger.error('listStudents', e);
    return { ok: false, error: e.message || 'listStudents failed' };
  }
});

exports.createStudent = onCall(async (req) => {
  await assertAdmin(req);
  try {
    const { email, password, displayName } = req.data || {};
    if (!email || !password) throw new HttpsError('invalid-argument', 'email/password required');

    const user = await auth.createUser({
      email,
      password,
      displayName: displayName || undefined,
      disabled: false,
    });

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
    logger.error('createStudent', e);
    return { ok: false, error: e.message || 'createStudent failed' };
  }
});

exports.updateStudent = onCall(async (req) => {
  await assertAdmin(req);
  try {
    const { uid, newPassword, active, displayName } = req.data || {};
    if (!uid) throw new HttpsError('invalid-argument', 'uid required');

    // Auth updates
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
    logger.error('updateStudent', e);
    return { ok: false, error: e.message || 'updateStudent failed' };
  }
});

exports.deleteStudent = onCall(async (req) => {
  await assertAdmin(req);
  try {
    const { uid } = req.data || {};
    if (!uid) throw new HttpsError('invalid-argument', 'uid required');

    await auth.deleteUser(uid);
    await db.doc(`users/${uid}`).delete();

    return { ok: true };
  } catch (e) {
    logger.error('deleteStudent', e);
    return { ok: false, error: e.message || 'deleteStudent failed' };
  }
});
