const encodeValue = value => {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (typeof value === 'string') return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encodeValue) } };
  return { mapValue: { fields: encodeFields(value) } };
};

const encodeFields = object => Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined).map(([key, value]) => [key, encodeValue(value)]));

const decodeValue = value => {
  if ('nullValue' in value) return null;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('stringValue' in value) return value.stringValue;
  if ('timestampValue' in value) return value.timestampValue;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(decodeValue);
  if ('mapValue' in value) return decodeFields(value.mapValue.fields || {});
  return null;
};

const decodeFields = fields => Object.fromEntries(Object.entries(fields || {}).map(([key, value]) => [key, decodeValue(value)]));

function context(req, requireAuth = true) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  const projectId = req.headers['x-firebase-project'] || process.env.REACT_APP_FIREBASE_PROJECT_ID;
  if (requireAuth && !token) throw Object.assign(new Error('Authentication required'), { status: 401 });
  if (!projectId) throw Object.assign(new Error('Firebase project ID is missing'), { status: 503 });
  return { token, base: `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents` };
}

async function request(req, method, documentPath, data) {
  const { token, base } = context(req);
  const response = await fetch(`${base}/${documentPath}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: data === undefined ? undefined : JSON.stringify({ fields: encodeFields(data) })
  });
  if (response.status === 404) return null;
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error?.message || 'Firestore request failed'), { status: response.status });
  return { id: result.name?.split('/').pop(), ...decodeFields(result.fields) };
}

async function getDocument(req, collection, id) {
  return request(req, 'GET', `${encodeURIComponent(collection)}/${encodeURIComponent(id)}`);
}

async function setDocument(req, collection, id, data) {
  return request(req, 'PATCH', `${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, data);
}

async function deleteDocument(req, collection, id) {
  const { token, base } = context(req);
  const response = await fetch(`${base}/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, {
    method: 'DELETE', headers: { Authorization: `Bearer ${token}` }
  });
  if (response.status !== 200 && response.status !== 204 && response.status !== 404) {
    const result = await response.json();
    throw Object.assign(new Error(result.error?.message || 'Firestore delete failed'), { status: response.status });
  }
}

async function addDocument(req, collection, data, documentId) {
  const { token, base } = context(req);
  const suffix = documentId ? `?documentId=${encodeURIComponent(documentId)}` : '';
  const response = await fetch(`${base}/${encodeURIComponent(collection)}${suffix}`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: encodeFields(data) })
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error?.message || 'Firestore request failed'), { status: response.status });
  return { id: result.name.split('/').pop(), ...decodeFields(result.fields) };
}

async function listDocuments(req, collection, allowPublic = false) {
  const { token, base } = context(req, !allowPublic);
  const response = await fetch(`${base}/${encodeURIComponent(collection)}?pageSize=300`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (response.status === 404) return [];
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error?.message || 'Firestore request failed'), { status: response.status });
  return (result.documents || []).map(document => ({ id: document.name.split('/').pop(), ...decodeFields(document.fields) }));
}

async function queryDocuments(req, collection, field, value, secondField, secondValue) {
  const { token, base } = context(req);
  const root = base.slice(0, -'/documents'.length);
  const filter = (fieldPath, fieldValue) => ({ fieldFilter: { field: { fieldPath }, op: 'EQUAL', value: encodeValue(fieldValue) } });
  const where = secondField
    ? { compositeFilter: { op: 'AND', filters: [filter(field, value), filter(secondField, secondValue)] } }
    : filter(field, value);
  const response = await fetch(`${root}/documents:runQuery`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collection }], where } })
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error?.message || 'Firestore query failed'), { status: response.status });
  return result.filter(item => item.document).map(item => ({ id: item.document.name.split('/').pop(), ...decodeFields(item.document.fields) }));
}

module.exports = { addDocument, deleteDocument, getDocument, listDocuments, queryDocuments, setDocument };
