/**
 * Security Rules Verification Suite (Dirty Dozen Adversarial Payloads)
 * Documents expected PERMISSION_DENIED behavior against firestore.rules.
 */
export const dirtyDozenPayloads = [
  {
    name: '01. Unauthenticated Product Creation',
    path: 'products/p1',
    auth: null,
    payload: { id: 'p1', name: 'Test', category: 'Feminino', active: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '02. Shadow Field Injection on Product',
    path: 'products/p2',
    auth: { uid: 'admin', token: { email: 'juniorwebcode@gmail.com', email_verified: true } },
    payload: {
      id: 'p2', name: 'Valid Name', shortDescription: 'Short desc', longDescription: 'Long luxury description',
      category: 'Feminino', price30ml: 89.9, price50ml: 149.9, price100ml: 249.9,
      stock30ml: 10, stock50ml: 10, stock100ml: 10, active: true, extraShadow: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '03. Oversized Product Name',
    path: 'products/p3',
    auth: { uid: 'admin', token: { email: 'juniorwebcode@gmail.com', email_verified: true } },
    payload: { id: 'p3', name: 'A'.repeat(300), category: 'Masculino' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '04. Invalid Category Enum',
    path: 'products/p4',
    auth: { uid: 'admin', token: { email: 'juniorwebcode@gmail.com', email_verified: true } },
    payload: { id: 'p4', name: 'Test', category: 'Other' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '05. Email Spoofing Admin Check (unverified email)',
    path: 'products/p5',
    auth: { uid: 'attacker', token: { email: 'juniorwebcode@gmail.com', email_verified: false } },
    payload: { id: 'p5', name: 'Spoof' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '06. Self-Assigned Admin Escalation',
    path: 'admins/attacker',
    auth: { uid: 'attacker', token: { email: 'attacker@example.com', email_verified: true } },
    payload: { uid: 'attacker', email: 'attacker@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '07. PII Leak via Order Get',
    path: 'orders/orderUserA',
    auth: { uid: 'userB', token: { email: 'b@example.com', email_verified: true } },
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '08. Unscoped Order List Query',
    path: 'orders',
    auth: { uid: 'userB', token: { email: 'b@example.com', email_verified: true } },
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '09. Identity Spoofing on Order Create',
    path: 'orders/o1',
    auth: { uid: 'userA', token: { email: 'a@example.com', email_verified: true } },
    payload: { id: 'o1', customerUid: 'userB', status: 'Pendente' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Client-Forged Timestamp on Order',
    path: 'orders/o2',
    auth: { uid: 'userA', token: { email: 'a@example.com', email_verified: true } },
    payload: { id: 'o2', customerUid: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Non-Admin Order Status Escalation',
    path: 'orders/o3',
    auth: { uid: 'userA', token: { email: 'a@example.com', email_verified: true } },
    payload: { status: 'Entregue' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Path Variable ID Poisoning',
    path: 'products/invalid id $$$',
    auth: { uid: 'admin', token: { email: 'juniorwebcode@gmail.com', email_verified: true } },
    payload: { id: 'invalid id $$$' },
    expected: 'PERMISSION_DENIED',
  },
];
