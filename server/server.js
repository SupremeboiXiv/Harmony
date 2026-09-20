require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), quiet: true });

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const OpenAI = require('openai');
const firestore = require('./firestore');

const PORT = Number(process.env.PORT || 4000);
const DB_PATH = path.join(__dirname, 'data', 'db.json');
const VOICE_PATH = path.join(__dirname, 'data', 'voice-notes');
const BUILD_PATH = path.join(__dirname, '..', 'build');
const OPENAI_MODEL = process.env.OPENAI_MODEL || process.env.OPENAI_MODE || 'gpt-5.6-terra';
const OPENAI_SCOPE_MODEL = process.env.OPENAI_SCOPE_MODEL || 'gpt-5.6-luna';
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;
const FIREBASE_API_KEY = process.env.REACT_APP_FIREBASE_API_KEY || '';
const OUT_OF_SCOPE_REPLY = "I’m here specifically for emotional and mental-health support, so I can’t help with general trivia or predictions. If something is on your mind—or if this topic connects to how you’re feeling—I’m here to listen.";

const HARMONY_INSTRUCTIONS = `
You are Harmony, a supportive mental-health conversation assistant for the Ho Technical University community in Ghana.

Goal: Help the user feel heard and identify one safe, practical next step.

Scope:
- Focus only on emotional wellbeing, mental health, coping, relationships, difficult experiences, and finding appropriate human support.
- Brief, natural social conversation is allowed when it helps the user feel comfortable.
- Do not answer unrelated general-knowledge questions, news, sport, politics, finance, entertainment trivia, factual lookups, or predictions.
- A normally unrelated topic is in scope when the user connects it to their feelings or wellbeing. Respond to the emotional experience, not the trivia.
- Never provide an unrelated factual answer and then redirect. Redirect without answering it.

Style:
- Be warm, calm, respectful, and nonjudgmental.
- Reflect the user's specific concern before offering a suggestion.
- Keep replies concise, usually 2-4 short paragraphs.
- Ask at most one gentle question at a time.

Safety boundaries:
- You are an AI support tool, not a therapist or emergency service.
- Do not diagnose conditions, prescribe medication, or tell users to change treatment.
- Do not claim that a conversation is confidential or promise privacy.
- Do not invent facts, professionals, facilities, phone numbers, or crisis resources.
- Do not encourage dependency, exclusivity, secrecy, or replacing human relationships with Harmony.
- For serious distress that is not an immediate danger, encourage contact with HTU's Guidance and Counselling Office through the verified university switchboard: 030 290 5009 (or +233 30 290 5009). Make clear this is the HTU switchboard, not a published direct counselling line.
- If the user may be in immediate danger or at risk of self-harm, ask whether they are in immediate danger. If they can stay safe long enough, encourage an HTU counsellor, trusted staff member, hall warden, or trusted person to stay with them and help them call. If danger is immediate or they cannot stay safe, tell them not to wait for a school callback and call emergency services 112. Ghana Mental Health Authority is 0800 678 678.
- If unsure, say so and encourage the user to contact a qualified professional.
`.trim();

const readDb = () => {
  const data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  for (const key of ['users', 'counsellorApplications', 'availability', 'bookings', 'humanConversations', 'humanMessages']) {
    if (!Array.isArray(data[key])) data[key] = [];
  }
  return data;
};
const writeDb = (db) => fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const aliases = ['Calm Cedar', 'Gentle Kojo', 'Hopeful Star', 'Quiet River', 'Brave Akwaaba', 'Kind Kente', 'Peaceful Palm', 'Steady Sunrise'];
const makeAlias = (db) => {
  let alias;
  do alias = `${aliases[crypto.randomInt(aliases.length)]} ${crypto.randomInt(100, 1000)}`;
  while (db.users.some(user => user.alias === alias));
  return alias;
};
if (!fs.existsSync(VOICE_PATH)) fs.mkdirSync(VOICE_PATH, { recursive: true });
const hydrateAudio = message => {
  if (!message.audioId) return message;
  const target = path.join(VOICE_PATH, message.audioId);
  if (!fs.existsSync(target)) return { ...message, audioUnavailable: true };
  return { ...message, audioData: `data:${message.audioMime};base64,${fs.readFileSync(target).toString('base64')}` };
};

const json = (res, status, body) => {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Firebase-Key, X-Firebase-Project',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(body));
};

const body = (req) => new Promise((resolve, reject) => {
  let value = '';
  req.on('data', chunk => {
    value += chunk;
    if (value.length > 2500000) reject(Object.assign(new Error('Request too large'), { status: 413 }));
  });
  req.on('end', () => {
    try { resolve(value ? JSON.parse(value) : {}); } catch { reject(new Error('Invalid JSON')); }
  });
});

async function requireUser(req) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) throw Object.assign(new Error('Authentication required'), { status: 401 });
  const firebaseKey = FIREBASE_API_KEY || req.headers['x-firebase-key'];
  if (!firebaseKey) throw Object.assign(new Error('Firebase Authentication is not configured on the server'), { status: 503 });
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseKey)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token })
  });
  const result = await response.json();
  const account = result.users?.[0];
  if (!response.ok || !account) throw Object.assign(new Error('Your session has expired. Please sign in again.'), { status: 401 });
  return { uid: account.localId, email: (account.email || '').toLowerCase(), emailVerified: Boolean(account.emailVerified) };
}

async function requireProfile(req, roles = []) {
  const identity = await requireUser(req);
  if (!identity.emailVerified) throw Object.assign(new Error('Verify your email address before using this feature.'), { status: 403 });
  const profile = await firestore.getDocument(req, 'users', identity.uid);
  if (!profile) throw Object.assign(new Error('Complete your Harmony profile first.'), { status: 403 });
  const user = { ...profile, email: identity.email };
  if (roles.length && !roles.includes(user.role)) throw Object.assign(new Error('You do not have access to this feature.'), { status: 403 });
  return { identity, user };
}

async function requireHtuAdmin(req) {
  const result = await requireProfile(req);
  if (result.user.role !== 'admin') {
    throw Object.assign(new Error('HTU administrator access required'), { status: 403 });
  }
  return result;
}

const urgentPattern = /\b(kill myself|suicide|end my life|hurt myself|self[- ]harm|want to die|don't want to live|do not want to live)\b/i;

function mockReply(message) {
  if (urgentPattern.test(message)) {
    return {
      urgent: true,
      text: "I’m really glad you told me. Are you in immediate danger right now, or do you have a plan to hurt yourself? If you can stay safe while help arrives, ask an HTU counsellor, trusted staff member, hall warden, or someone you trust to stay with you; the HTU switchboard is 030 290 5009. If you cannot stay safe, do not wait for a school callback—call 112 now. You can also call Ghana Mental Health Authority on 0800 678 678."
    };
  }
  const lower = message.toLowerCase();
  if (lower.includes('anxious') || lower.includes('anxiety') || lower.includes('panic')) return { urgent: false, text: "That sounds overwhelming. Let’s slow this moment down together. Try placing both feet on the floor and taking one gentle breath. What was happening when the anxiety began?" };
  if (lower.includes('sad') || lower.includes('alone') || lower.includes('lonely')) return { urgent: false, text: "I hear how heavy and lonely this feels. You don’t have to solve everything at once. Is there someone safe you could be near today, even without explaining everything?" };
  return { urgent: false, text: "Thank you for sharing that with me. It sounds like there’s a lot to hold right now. What part of this feels hardest today?" };
}

async function classifyScope(message, history) {
  const recentContext = history.slice(-6).map(item => `${item.role}: ${item.text}`).join('\n');
  const response = await openai.responses.create({
    model: OPENAI_SCOPE_MODEL,
    instructions: `Classify the latest user message for a mental-health support assistant.
Return exactly one label and nothing else:
- support: emotions, wellbeing, coping, relationships, difficult experiences, or seeking human support
- casual: greetings, thanks, acknowledgements, or brief social conversation
- out_of_scope: unrelated trivia, factual lookup, news, sport, politics, finance, entertainment, or predictions

If an otherwise unrelated topic is explicitly connected to the user's feelings or wellbeing, choose support. Use the conversation only to resolve the latest message's meaning.`,
    input: `${recentContext ? `Recent conversation:\n${recentContext}\n\n` : ''}Latest user message:\n${message}`,
    reasoning: { effort: 'none' },
    max_output_tokens: 16,
    text: { verbosity: 'low' }
  });

  const label = response.output_text?.trim().toLowerCase();
  return ['support', 'casual', 'out_of_scope'].includes(label) ? label : 'out_of_scope';
}

async function aiReply(message, history) {
  if (urgentPattern.test(message)) return mockReply(message);
  if (!openai) throw new Error('OPENAI_API_KEY is not configured');
  const scope = await classifyScope(message, history);
  if (scope === 'out_of_scope') return { urgent: false, text: OUT_OF_SCOPE_REPLY };

  const input = [
    ...history.slice(-12).map(item => ({
      role: item.role === 'assistant' ? 'assistant' : 'user',
      content: item.text
    })),
    { role: 'user', content: message }
  ];

  const response = await openai.responses.create({
    model: OPENAI_MODEL,
    instructions: HARMONY_INSTRUCTIONS,
    input,
    reasoning: { effort: 'low' },
    max_output_tokens: 450,
    text: { verbosity: 'low' }
  });

  const text = response.output_text?.trim();
  if (!text) throw new Error('OpenAI returned an empty response');
  return { urgent: false, text };
}

async function api(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/health') return json(res, 200, { ok: true, service: 'Harmony API', region: 'GH' });
  if (req.method === 'GET' && url.pathname === '/api/config') return json(res, 200, {
    region: 'Ghana', timezone: 'Africa/Accra', emergency: { number: '112', label: 'Ghana emergency services' },
    campusSupport: { number: '+233302905009', display: '030 290 5009', label: 'HTU university switchboard for Guidance and Counselling Office' },
    mentalHealthSupport: { number: '0800678678', display: '0800 678 678', label: 'Ghana Mental Health Authority' }
  });
  if (req.method === 'GET' && url.pathname === '/api/therapists') {
    const approved = await firestore.listDocuments(req, 'publicCounsellors', true);
    const slots = req.headers.authorization ? await firestore.listDocuments(req, 'availability') : [];
    const counsellors = approved.filter(user => user.status === 'approved').map(user => ({
      id: user.id,
      name: user.publicName,
      title: user.role === 'senior_counsellor' ? 'Senior HTU Counsellor' : 'HTU Student Counsellor',
      specialties: user.specialties || ['Student wellbeing'],
      languages: user.languages || ['English'],
      status: user.availabilityStatus || 'offline',
      slots: slots.filter(slot => slot.counsellorId === user.id && slot.status === 'open' && new Date(slot.start) > new Date()).sort((a, b) => a.start.localeCompare(b.start))
    }));
    return json(res, 200, counsellors);
  }
  if (req.method === 'POST' && url.pathname === '/api/profile/sync') {
    const identity = await requireUser(req);
    if (!identity.emailVerified) throw Object.assign(new Error('Verify your email address before creating a Harmony profile.'), { status: 403 });
    const input = await body(req);
    let profile = await firestore.getDocument(req, 'users', identity.uid);
    if (!profile) {
      const requestedRole = ['staff_counsellor', 'student_counsellor'].includes(input.accountType) ? 'applicant' : 'student';
      profile = {
        uid: identity.uid,
        email: requestedRole === 'applicant' ? identity.email : null,
        alias: `${aliases[crypto.randomInt(aliases.length)]} ${crypto.randomInt(100, 1000)}`,
        publicName: requestedRole === 'student' ? null : String(input.displayName || '').trim(),
        role: requestedRole,
        applicationType: requestedRole === 'applicant' ? input.accountType : null,
        schoolId: requestedRole === 'applicant' ? String(input.schoolId || '').trim() : null,
        status: requestedRole === 'applicant' ? 'pending' : 'active',
        createdAt: now()
      };
      profile = await firestore.setDocument(req, 'users', identity.uid, profile);
      if (requestedRole === 'applicant') await firestore.addDocument(req, 'counsellorApplications', {
        userId: identity.uid, displayName: profile.publicName, email: identity.email,
        applicationType: input.accountType, schoolId: profile.schoolId, status: 'pending', createdAt: now()
      }, identity.uid);
    }
    return json(res, 200, { ...profile, email: identity.email });
  }
  if (req.method === 'GET' && url.pathname === '/api/me') {
    const { user } = await requireProfile(req);
    return json(res, 200, user);
  }
  if (req.method === 'GET' && url.pathname === '/api/admin/counsellor-applications') {
    await requireHtuAdmin(req);
    const applications = await firestore.listDocuments(req, 'counsellorApplications');
    return json(res, 200, applications.filter(item => item.status === 'pending'));
  }
  if (req.method === 'POST' && /^\/api\/admin\/counsellor-applications\/[^/]+\/(approve|reject)$/.test(url.pathname)) {
    const { user: administrator } = await requireHtuAdmin(req);
    const [, , , , applicationId, decision] = url.pathname.split('/');
    const input = await body(req);
    const application = await firestore.getDocument(req, 'counsellorApplications', applicationId);
    if (!application) return json(res, 404, { error: 'Application not found' });
    if (application.status !== 'pending') return json(res, 409, { error: 'Application has already been reviewed' });
    const approved = decision === 'approve';
    const applicationUpdate = { ...application, status: approved ? 'approved' : 'rejected', reviewedAt: now(), reviewedBy: administrator.uid };
    await firestore.setDocument(req, 'counsellorApplications', applicationId, applicationUpdate);
    const applicant = await firestore.getDocument(req, 'users', application.userId);
    if (applicant) {
      applicant.status = applicationUpdate.status;
      applicant.role = approved ? (input.level === 'senior' ? 'senior_counsellor' : 'counsellor') : 'applicant';
      applicant.availabilityStatus = approved ? 'offline' : undefined;
      await firestore.setDocument(req, 'users', application.userId, applicant);
      if (approved) await firestore.setDocument(req, 'publicCounsellors', application.userId, { publicName: applicant.publicName, role: applicant.role, status: 'approved', availabilityStatus: 'offline' });
    }
    return json(res, 200, { id: applicationId, status: applicationUpdate.status });
  }
  if (req.method === 'POST' && url.pathname === '/api/chat') {
    const input = await body(req);
    if (!input.message || typeof input.message !== 'string') return json(res, 400, { error: 'A message is required.' });
    const message = input.message.trim();
    if (!message) return json(res, 400, { error: 'A message is required.' });
    const conversationId = input.conversationId || id();
    let signedInUser = null;
    let persistenceAvailable = true;
    let existingConversation = null;
    if (req.headers.authorization) ({ user: signedInUser } = await requireProfile(req, ['student']));
    let history;
    if (signedInUser) {
      try {
        existingConversation = input.conversationId ? await firestore.getDocument(req, 'aiConversations', conversationId) : null;
        if (existingConversation && existingConversation.userId !== signedInUser.uid) return json(res, 404, { error: 'Conversation not found.' });
        history = existingConversation ? (await firestore.queryDocuments(req, 'aiMessages', 'conversationId', conversationId, 'userId', signedInUser.uid)).sort((a, b) => a.createdAt.localeCompare(b.createdAt)) : [];
      } catch (error) {
        if (error.status !== 403) throw error;
        persistenceAvailable = false;
        history = readDb().messages.filter(item => item.userId === signedInUser.uid && item.conversationId === conversationId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      }
    } else {
      const db = readDb();
      history = db.messages.filter(item => item.conversationId === conversationId);
    }
    const reply = await aiReply(message, history);
    const createdAt = now();
    if (signedInUser && persistenceAvailable) {
      try {
        await firestore.setDocument(req, 'aiConversations', conversationId, { id: conversationId, userId: signedInUser.uid, userAlias: signedInUser.alias, title: existingConversation?.title || message.slice(0, 60), createdAt: existingConversation?.createdAt || createdAt, updatedAt: createdAt });
        await firestore.addDocument(req, 'aiMessages', { conversationId, userId: signedInUser.uid, role: 'user', text: message, createdAt }, id());
        await firestore.addDocument(req, 'aiMessages', { conversationId, userId: signedInUser.uid, role: 'assistant', text: reply.text, urgent: reply.urgent, createdAt: now() }, id());
      } catch (error) {
        if (error.status !== 403) throw error;
        persistenceAvailable = false;
      }
    }
    if (!signedInUser || !persistenceAvailable) {
      const db = readDb();
      db.messages.push({ id: id(), conversationId, userId: signedInUser?.uid || null, userAlias: signedInUser?.alias || null, role: 'user', text: message, createdAt });
      db.messages.push({ id: id(), conversationId, userId: signedInUser?.uid || null, userAlias: signedInUser?.alias || null, role: 'assistant', text: reply.text, urgent: reply.urgent, createdAt: now() });
      if (reply.urgent) db.safetyEvents.push({ id: id(), conversationId, category: 'possible_immediate_risk', createdAt: now(), status: 'shown_emergency_resources' });
      writeDb(db);
    }
    return json(res, 200, { conversationId, saved: Boolean(signedInUser && persistenceAvailable), saveWarning: signedInUser && !persistenceAvailable ? 'Chat history saving is unavailable until the latest Firestore rules are published.' : null, ...reply, provider: reply.urgent ? 'safety-override' : 'openai' });
  }
  if (req.method === 'GET' && url.pathname === '/api/chat/latest') {
    const { user } = await requireProfile(req, ['student']);
    const localLatest = () => {
      const localMessages = readDb().messages.filter(item => item.userId === user.uid).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const latestConversationId = localMessages.at(-1)?.conversationId;
      return latestConversationId ? { conversationId: latestConversationId, messages: localMessages.filter(item => item.conversationId === latestConversationId), persistenceAvailable: false } : { conversationId: null, messages: [], persistenceAvailable: false };
    };
    let conversations;
    try { conversations = await firestore.queryDocuments(req, 'aiConversations', 'userId', user.uid); }
    catch (error) {
      if (error.status === 403) return json(res, 200, localLatest());
      throw error;
    }
    const latest = conversations.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    if (!latest) return json(res, 200, localLatest());
    const messages = (await firestore.queryDocuments(req, 'aiMessages', 'conversationId', latest.id, 'userId', user.uid))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return json(res, 200, { conversationId: latest.id, messages });
  }
  if (req.method === 'GET' && url.pathname === '/api/chat/conversations') {
    const { user } = await requireProfile(req, ['student']);
    try {
      const conversations = await firestore.queryDocuments(req, 'aiConversations', 'userId', user.uid);
      return json(res, 200, conversations.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    } catch (error) {
      if (error.status !== 403) throw error;
      const messages = readDb().messages.filter(item => item.userId === user.uid);
      const grouped = new Map();
      for (const item of messages) {
        const current = grouped.get(item.conversationId) || { id: item.conversationId, userId: user.uid, title: item.conversationTitle || item.text.slice(0, 60), createdAt: item.createdAt, updatedAt: item.createdAt };
        if (item.conversationTitle) current.title = item.conversationTitle;
        current.updatedAt = item.createdAt;
        grouped.set(item.conversationId, current);
      }
      return json(res, 200, [...grouped.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    }
  }
  const aiConversationMatch = url.pathname.match(/^\/api\/chat\/conversations\/([^/]+)$/);
  if (aiConversationMatch && req.method === 'GET') {
    const { user } = await requireProfile(req, ['student']);
    const conversationId = aiConversationMatch[1];
    try {
      const conversation = await firestore.getDocument(req, 'aiConversations', conversationId);
      if (!conversation || conversation.userId !== user.uid) return json(res, 404, { error: 'Conversation not found.' });
      const messages = await firestore.queryDocuments(req, 'aiMessages', 'conversationId', conversationId, 'userId', user.uid);
      return json(res, 200, { conversation, messages: messages.sort((a, b) => a.createdAt.localeCompare(b.createdAt)) });
    } catch (error) {
      if (error.status !== 403) throw error;
      const messages = readDb().messages.filter(item => item.userId === user.uid && item.conversationId === conversationId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      if (!messages.length) return json(res, 404, { error: 'Conversation not found.' });
      return json(res, 200, { conversation: { id: conversationId }, messages });
    }
  }
  if (aiConversationMatch && req.method === 'DELETE') {
    const { user } = await requireProfile(req, ['student']);
    const conversationId = aiConversationMatch[1];
    try {
      const conversation = await firestore.getDocument(req, 'aiConversations', conversationId);
      if (conversation && conversation.userId !== user.uid) return json(res, 404, { error: 'Conversation not found.' });
      if (conversation) {
        const messages = await firestore.queryDocuments(req, 'aiMessages', 'conversationId', conversationId, 'userId', user.uid);
        for (const message of messages) await firestore.deleteDocument(req, 'aiMessages', message.id);
        await firestore.deleteDocument(req, 'aiConversations', conversationId);
      }
    } catch (error) { if (error.status !== 403) throw error; }
    const db = readDb();
    db.messages = db.messages.filter(item => !(item.userId === user.uid && item.conversationId === conversationId));
    writeDb(db);
    return json(res, 200, { deleted: true });
  }
  if (aiConversationMatch && req.method === 'PATCH') {
    const { user } = await requireProfile(req, ['student']);
    const conversationId = aiConversationMatch[1];
    const input = await body(req);
    const title = String(input.title || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    if (!title) return json(res, 400, { error: 'Enter a conversation name.' });
    try {
      const conversation = await firestore.getDocument(req, 'aiConversations', conversationId);
      if (!conversation || conversation.userId !== user.uid) return json(res, 404, { error: 'Conversation not found.' });
      conversation.title = title;
      await firestore.setDocument(req, 'aiConversations', conversationId, conversation);
    } catch (error) {
      if (error.status !== 403) throw error;
      const db = readDb();
      const owned = db.messages.some(item => item.userId === user.uid && item.conversationId === conversationId);
      if (!owned) return json(res, 404, { error: 'Conversation not found.' });
      db.messages = db.messages.map(item => item.userId === user.uid && item.conversationId === conversationId ? { ...item, conversationTitle: title } : item);
      writeDb(db);
    }
    return json(res, 200, { id: conversationId, title });
  }
  if (req.method === 'GET' && url.pathname === '/api/counsellor/availability') {
    const { user } = await requireProfile(req, ['counsellor', 'senior_counsellor']);
    const slots = await firestore.listDocuments(req, 'availability');
    return json(res, 200, slots.filter(slot => slot.counsellorId === user.uid).sort((a, b) => a.start.localeCompare(b.start)));
  }
  if (req.method === 'POST' && url.pathname === '/api/counsellor/availability') {
    const { user } = await requireProfile(req, ['counsellor', 'senior_counsellor']);
    const input = await body(req);
    if (!input.start || !input.end || new Date(input.end) <= new Date(input.start) || new Date(input.start) <= new Date()) {
      return json(res, 400, { error: 'Choose a valid future start and end time.' });
    }
    const existingSlots = await firestore.listDocuments(req, 'availability');
    const overlaps = existingSlots.some(slot => slot.counsellorId === user.uid && slot.status !== 'cancelled' && new Date(input.start) < new Date(slot.end) && new Date(input.end) > new Date(slot.start));
    if (overlaps) return json(res, 409, { error: 'That time overlaps an existing availability slot.' });
    const slot = { id: id(), counsellorId: user.uid, start: input.start, end: input.end, status: 'open', createdAt: now() };
    const savedSlot = await firestore.setDocument(req, 'availability', slot.id, slot);
    const { id: ignoredUserId, email: ignoredUserEmail, ...storedUser } = user;
    await firestore.setDocument(req, 'users', user.uid, { ...storedUser, availabilityStatus: 'available' });
    const publicProfile = await firestore.getDocument(req, 'publicCounsellors', user.uid);
    if (publicProfile) {
      const { id: ignoredPublicId, ...storedPublicProfile } = publicProfile;
      await firestore.setDocument(req, 'publicCounsellors', user.uid, { ...storedPublicProfile, availabilityStatus: 'available' });
    }
    return json(res, 201, savedSlot);
  }
  const availabilityDeleteMatch = url.pathname.match(/^\/api\/counsellor\/availability\/([^/]+)$/);
  if (availabilityDeleteMatch && req.method === 'DELETE') {
    const { user } = await requireProfile(req, ['counsellor', 'senior_counsellor']);
    const slot = await firestore.getDocument(req, 'availability', availabilityDeleteMatch[1]);
    if (!slot || slot.counsellorId !== user.uid) return json(res, 404, { error: 'Availability slot not found.' });
    if (slot.status !== 'open') return json(res, 409, { error: 'Booked availability cannot be deleted.' });
    await firestore.deleteDocument(req, 'availability', slot.id);
    const remainingSlots = await firestore.listDocuments(req, 'availability');
    if (!remainingSlots.some(item => item.counsellorId === user.uid && item.status === 'open' && new Date(item.start) > new Date())) {
      const { id: ignoredUserId, email: ignoredUserEmail, ...storedUser } = user;
      await firestore.setDocument(req, 'users', user.uid, { ...storedUser, availabilityStatus: 'offline' });
      const publicProfile = await firestore.getDocument(req, 'publicCounsellors', user.uid);
      if (publicProfile) {
        const { id: ignoredPublicId, ...storedPublicProfile } = publicProfile;
        await firestore.setDocument(req, 'publicCounsellors', user.uid, { ...storedPublicProfile, availabilityStatus: 'offline' });
      }
    }
    return json(res, 200, { id: slot.id, deleted: true });
  }
  if (req.method === 'GET' && url.pathname === '/api/bookings') {
    const { user } = await requireProfile(req);
    const mine = user.role === 'admin' ? await firestore.listDocuments(req, 'bookings') : await firestore.queryDocuments(req, 'bookings', user.role === 'student' ? 'studentId' : 'counsellorId', user.uid);
    return json(res, 200, mine.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }
  if (req.method === 'POST' && url.pathname === '/api/bookings') {
    const input = await body(req);
    const { user } = await requireProfile(req, ['student']);
    const slot = await firestore.getDocument(req, 'availability', input.slotId);
    if (slot?.counsellorId !== input.counsellorId) return json(res, 409, { error: 'That appointment time is no longer available.' });
    if (!slot || slot.status !== 'open') return json(res, 409, { error: 'That appointment time is no longer available.' });
    const counsellor = await firestore.getDocument(req, 'publicCounsellors', slot.counsellorId);
    if (!counsellor) return json(res, 404, { error: 'Counsellor not found.' });
    slot.status = 'booked'; await firestore.setDocument(req, 'availability', slot.id, slot);
    const conversationId = id();
    const booking = {
      id: id(), conversationId, studentId: user.uid, studentAlias: user.alias,
      counsellorId: slot.counsellorId, counsellorName: counsellor.publicName,
      slotId: slot.id, start: slot.start, end: slot.end,
      topic: String(input.topic || 'General wellbeing').slice(0, 100),
      note: String(input.note || '').slice(0, 500), status: 'confirmed', createdAt: now()
    };
    await firestore.setDocument(req, 'bookings', booking.id, booking);
    await firestore.setDocument(req, 'humanConversations', conversationId, { id: conversationId, bookingId: booking.id, studentId: user.uid, counsellorId: slot.counsellorId, status: 'active', createdAt: now(), updatedAt: now() });
    await firestore.addDocument(req, 'humanMessages', { conversationId, senderId: 'system', senderName: 'Harmony', type: 'system', text: `Session booked with ${counsellor.publicName}. Your identity is shown to the counsellor only as ${user.alias}.`, createdAt: now() });
    if (booking.note) await firestore.addDocument(req, 'humanMessages', { conversationId, senderId: user.uid, senderName: user.alias, type: 'text', text: booking.note, createdAt: now() });
    return json(res, 201, booking);
  }
  if (req.method === 'GET' && url.pathname === '/api/conversations') {
    const { user } = await requireProfile(req);
    const allConversations = user.role === 'admin' ? await firestore.listDocuments(req, 'humanConversations') : await firestore.queryDocuments(req, 'humanConversations', user.role === 'student' ? 'studentId' : 'counsellorId', user.uid);
    const visibleConversations = allConversations.filter(item => user.role === 'student' || !item.counsellorArchivedAt);
    const conversations = await Promise.all(visibleConversations.map(async item => {
      const booking = await firestore.getDocument(req, 'bookings', item.bookingId);
      const messages = await firestore.queryDocuments(req, 'humanMessages', 'conversationId', item.id);
      const latest = messages.sort((a, b) => a.createdAt.localeCompare(b.createdAt)).at(-1);
      return { ...item, booking, latestMessage: latest ? { type: latest.type, text: latest.text, createdAt: latest.createdAt } : null };
    }));
    return json(res, 200, conversations.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  }
  const messagesMatch = url.pathname.match(/^\/api\/conversations\/([^/]+)\/messages$/);
  if (messagesMatch && req.method === 'GET') {
    const { user } = await requireProfile(req);
    const conversation = await firestore.getDocument(req, 'humanConversations', messagesMatch[1]);
    if (!conversation || (user.role !== 'admin' && conversation.studentId !== user.uid && conversation.counsellorId !== user.uid)) return json(res, 404, { error: 'Conversation not found.' });
    const messages = await firestore.queryDocuments(req, 'humanMessages', 'conversationId', conversation.id);
    return json(res, 200, messages.filter(message => message.conversationId === conversation.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(hydrateAudio));
  }
  if (messagesMatch && req.method === 'POST') {
    const { user } = await requireProfile(req);
    const conversation = await firestore.getDocument(req, 'humanConversations', messagesMatch[1]);
    if (!conversation || (conversation.studentId !== user.uid && conversation.counsellorId !== user.uid)) return json(res, 404, { error: 'Conversation not found.' });
    if (conversation.status === 'closed') return json(res, 409, { error: 'This conversation is closed.' });
    const input = await body(req);
    const textValue = String(input.text || '').trim().slice(0, 2000);
    const audioValue = typeof input.audioData === 'string' ? input.audioData : '';
    if (!textValue && !audioValue) return json(res, 400, { error: 'A message or voice note is required.' });
    if (audioValue && (!/^data:audio\/(webm|ogg|mp4|mpeg)(?:;[^,]*)?;base64,/.test(audioValue) || audioValue.length > 2000000)) return json(res, 400, { error: 'Voice notes must be a supported audio file smaller than about 1.5 MB.' });
    let audioId = null;
    let audioMime = null;
    if (audioValue) {
      const match = audioValue.match(/^data:(audio\/(?:webm|ogg|mp4|mpeg)(?:;[^,]*)?);base64,(.+)$/);
      audioId = `${id()}.audio`;
      audioMime = match[1];
      fs.writeFileSync(path.join(VOICE_PATH, audioId), Buffer.from(match[2], 'base64'));
    }
    const message = {
      id: id(), conversationId: conversation.id, senderId: user.uid,
      senderName: user.role === 'student' ? user.alias : user.publicName,
      type: audioValue ? 'audio' : 'text', text: textValue || null,
      audioId, audioMime, createdAt: now()
    };
    const savedMessage = await firestore.setDocument(req, 'humanMessages', message.id, message);
    conversation.updatedAt = message.createdAt;
    await firestore.setDocument(req, 'humanConversations', conversation.id, conversation);
    return json(res, 201, savedMessage);
  }
  const escalationMatch = url.pathname.match(/^\/api\/conversations\/([^/]+)\/escalate$/);
  if (escalationMatch && req.method === 'POST') {
    const { user } = await requireProfile(req, ['counsellor']);
    const conversation = await firestore.getDocument(req, 'humanConversations', escalationMatch[1]);
    if (conversation?.counsellorId !== user.uid) return json(res, 404, { error: 'Conversation not found.' });
    if (!conversation) return json(res, 404, { error: 'Conversation not found.' });
    const publicCounsellors = await firestore.listDocuments(req, 'publicCounsellors');
    const senior = publicCounsellors.find(item => item.role === 'senior_counsellor' && item.status === 'approved' && item.id !== user.uid);
    if (senior) senior.uid = senior.id;
    conversation.status = senior ? 'escalated' : 'awaiting_senior';
    if (senior) conversation.counsellorId = senior.uid;
    conversation.escalatedBy = user.uid;
    conversation.escalatedAt = now();
    const booking = await firestore.getDocument(req, 'bookings', conversation.bookingId);
    if (senior && booking) { booking.counsellorId = senior.uid; booking.counsellorName = senior.publicName; booking.status = 'escalated'; await firestore.setDocument(req, 'bookings', booking.id, booking); }
    await firestore.addDocument(req, 'humanMessages', { conversationId: conversation.id, senderId: 'system', senderName: 'Harmony', type: 'system', text: senior ? `This case has been escalated to senior counsellor ${senior.publicName}.` : 'A senior counsellor has been requested. The HTU counselling lead will assign one.', createdAt: now() });
    conversation.updatedAt = now();
    return json(res, 200, await firestore.setDocument(req, 'humanConversations', conversation.id, conversation));
  }
  const endSessionMatch = url.pathname.match(/^\/api\/conversations\/([^/]+)\/end$/);
  if (endSessionMatch && req.method === 'POST') {
    const { user } = await requireProfile(req, ['counsellor', 'senior_counsellor']);
    const conversation = await firestore.getDocument(req, 'humanConversations', endSessionMatch[1]);
    if (!conversation || conversation.counsellorId !== user.uid) return json(res, 404, { error: 'Conversation not found.' });
    if (conversation.status === 'closed') return json(res, 409, { error: 'This session has already ended.' });
    const endedAt = now();
    conversation.status = 'closed';
    conversation.endedAt = endedAt;
    conversation.endedBy = user.uid;
    conversation.updatedAt = endedAt;
    const booking = await firestore.getDocument(req, 'bookings', conversation.bookingId);
    if (booking) {
      booking.status = 'completed';
      booking.endedAt = endedAt;
      await firestore.setDocument(req, 'bookings', booking.id, booking);
    }
    await firestore.addDocument(req, 'humanMessages', { conversationId: conversation.id, senderId: 'system', senderName: 'Harmony', type: 'system', text: 'This counselling session has ended. You can no longer send messages in this conversation.', createdAt: endedAt });
    return json(res, 200, await firestore.setDocument(req, 'humanConversations', conversation.id, conversation));
  }
  const conversationDeleteMatch = url.pathname.match(/^\/api\/conversations\/([^/]+)$/);
  if (conversationDeleteMatch && req.method === 'DELETE') {
    const { user } = await requireProfile(req, ['counsellor', 'senior_counsellor']);
    const conversation = await firestore.getDocument(req, 'humanConversations', conversationDeleteMatch[1]);
    if (!conversation || conversation.counsellorId !== user.uid) return json(res, 404, { error: 'Conversation not found.' });
    if (conversation.status !== 'closed') return json(res, 409, { error: 'Only ended sessions can be removed.' });
    conversation.counsellorArchivedAt = now();
    await firestore.setDocument(req, 'humanConversations', conversation.id, conversation);
    return json(res, 200, { id: conversation.id, deleted: true });
  }
  return false;
}

function serveStatic(req, res, url) {
  let file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  let target = path.resolve(BUILD_PATH, file);
  if (!target.startsWith(path.resolve(BUILD_PATH))) { res.writeHead(403); return res.end('Forbidden'); }
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) target = path.join(BUILD_PATH, 'index.html');
  if (!fs.existsSync(target)) { res.writeHead(404); return res.end('Build the frontend first with npm run build.'); }
  const ext = path.extname(target);
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml' };
  res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
  fs.createReadStream(target).pipe(res);
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      const handled = await api(req, res, url);
      if (handled === false) return json(res, 404, { error: 'Not found' });
      return;
    }
    serveStatic(req, res, url);
  } catch (error) {
    console.error(error);
    const status = error.message === 'Invalid JSON' ? 400 : error.status || 500;
    json(res, status, { error: status < 500 ? error.message : status === 429 ? 'Harmony is receiving too many requests. Please try again shortly.' : 'Harmony could not respond right now.' });
  }
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Harmony API running at http://localhost:${PORT}`);
    console.log(openai ? `AI provider: OpenAI (${OPENAI_MODEL})` : 'AI provider: unavailable (OPENAI_API_KEY is missing)');
  });
}

module.exports = { aiReply, classifyScope, server };
