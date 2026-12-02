import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SUPPORT_TICKETS } from '../data/seedData';
import {
  appendSupportMessage,
  escalateTicketToSpecialist,
  filterOwnerVisibleTickets,
  filterSpecialistTicketHistory,
  getOrCreateUserSupportTicket,
  markTicketReadByRole,
  setSupportTicketStatusBySpecialist,
  validateSpecialistVerification,
} from './supportLogic';

test('supportLogic creates user tickets, appends messages, escalates to human specialist, and tracks unread counts', () => {
  const draft = getOrCreateUserSupportTicket(INITIAL_SUPPORT_TICKETS, {
    id: 'acc-main',
    name: 'آرش محمدی',
    username: '@arash_mohammadi',
    phone: '09123456789',
  });
  assert.equal(draft.username, '@arash_mohammadi');

  const withUserMsg = appendSupportMessage(
    INITIAL_SUPPORT_TICKETS,
    draft,
    { sender: 'user', senderName: 'آرش محمدی', text: 'تراکنش کیف پول من انجام نشد' },
    { incrementOwnerUnread: true }
  );
  const created = withUserMsg.find((t) => t.id === draft.id);
  assert.ok(created);
  assert.equal(created.unreadByOwner, 1);

  // Private AI-only tickets should NOT appear in owner inbox before escalation
  assert.equal(filterOwnerVisibleTickets(withUserMsg).some((t) => t.id === draft.id), false);

  const escalated = escalateTicketToSpecialist(withUserMsg, draft.id, 'آرش محمدی');
  const escTicket = escalated.find((t) => t.id === draft.id);
  assert.equal(escTicket?.status, 'waiting_agent');
  assert.equal(filterOwnerVisibleTickets(escalated).some((t) => t.id === draft.id), true);
  assert.equal(
    filterSpecialistTicketHistory(escalated, '@arash_mohammadi').some((t) => t.id === draft.id),
    true
  );

  const readByOwner = markTicketReadByRole(escalated, draft.id, 'owner');
  assert.equal(readByOwner.find((t) => t.id === draft.id)?.unreadByOwner, 0);

  const closedBySpecialist = setSupportTicketStatusBySpecialist(readByOwner, draft.id, 'resolved');
  assert.equal(closedBySpecialist.find((t) => t.id === draft.id)?.status, 'resolved');
  assert.equal(filterOwnerVisibleTickets(closedBySpecialist).some((t) => t.id === draft.id), true);

  const reopened = setSupportTicketStatusBySpecialist(closedBySpecialist, draft.id, 'agent_replied');
  assert.equal(reopened.find((t) => t.id === draft.id)?.status, 'agent_replied');
});

test('validateSpecialistVerification enforces phone or @handle plus valid last name before ticket access', () => {
  const missingId = validateSpecialistVerification('', 'محمدی');
  assert.equal(missingId.ok, false);

  const missingLast = validateSpecialistVerification('09123456789', 'ا');
  assert.equal(missingLast.ok, false);

  const phoneOk = validateSpecialistVerification('۰۹۱۲۳۴۵۶۷۸۹', 'محمدی');
  assert.equal(phoneOk.ok, true);
  assert.equal(phoneOk.normalizedIdentifier, '09123456789');
  assert.equal(phoneOk.lastName, 'محمدی');

  const handleOk = validateSpecialistVerification('Sara_Art', 'رضایی');
  assert.equal(handleOk.ok, true);
  assert.equal(handleOk.normalizedIdentifier, '@sara_art');
});


