import {
  findContactsByEmailOrPhone,
  findAllLinkedContacts,
  createContact,
  updateContactToSecondary,
  reassignSecondaries,
  findContactById,
} from '../database/contactRepository';
import { Contact,ConsolidatedContact, IdentifyRequest } from '../types';


async function resolvePrimary(contact: Contact): Promise<Contact> {
  if (contact.linkPrecedence === 'primary') return contact;
  if (contact.linkedId) {
    const parent = await findContactById(contact.linkedId);
    if (parent) return resolvePrimary(parent);
  }
  return contact;
}


async function buildConsolidatedResponse(primaryId: number): Promise<ConsolidatedContact> {
  const allContacts = await findAllLinkedContacts(primaryId);
  const primary = allContacts.find((c) => c.id === primaryId)!;
  const secondaries = allContacts.filter((c) => c.id !== primaryId);

  const emails: string[] = [];
  const phoneNumbers: string[] = [];

  // Primary's data always first
  if (primary.email) emails.push(primary.email);
  if (primary.phoneNumber) phoneNumbers.push(primary.phoneNumber);

  for (const sec of secondaries) {
    if (sec.email && !emails.includes(sec.email)) emails.push(sec.email);
    if (sec.phoneNumber && !phoneNumbers.includes(sec.phoneNumber)) phoneNumbers.push(sec.phoneNumber);
  }

  return {
    primaryContatctId: primaryId,
    emails,
    phoneNumbers,
    secondaryContactIds: secondaries.map((s) => s.id),
  };
}


export async function identifyContact(req: IdentifyRequest): Promise<ConsolidatedContact> {
  const { email, phoneNumber } = req;

  // 1. Find all existing contacts matching email OR phone
  const matchingContacts = await findContactsByEmailOrPhone(email, phoneNumber);

  // 2. No matches → brand new customer
  if (matchingContacts.length === 0) {
    const newContact = await createContact({
      email: email ?? null,
      phoneNumber: phoneNumber ?? null,
      linkPrecedence: 'primary',
    });
    return buildConsolidatedResponse(newContact.id);
  }
  // 3. Resolve primary contacts for all matches
  const primaryContacts: Contact[] = [];
  for (const contact of matchingContacts) {
    const primary = await resolvePrimary(contact);
    if (!primaryContacts.find((p) => p.id === primary.id)) {
      primaryContacts.push(primary);
    }
  }

  // 4. Sort primaries by creation date — oldest is the true primary
  primaryContacts.sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  const truePrimary = primaryContacts[0];

  for (let i = 1; i < primaryContacts.length; i++) {
    const newerPrimary = primaryContacts[i];
    await reassignSecondaries(newerPrimary.id, truePrimary.id);
    await updateContactToSecondary(newerPrimary.id, truePrimary.id);
  }

  const allContacts = await findAllLinkedContacts(truePrimary.id);

  const emailExists = !email || allContacts.some((c) => c.email === email);
  const phoneExists = !phoneNumber || allContacts.some((c) => c.phoneNumber === phoneNumber);

  if (!emailExists || !phoneExists) {
    await createContact({
      email: email ?? null,
      phoneNumber: phoneNumber ?? null,
      linkedId: truePrimary.id,
      linkPrecedence: 'secondary',
    });
  }

  return buildConsolidatedResponse(truePrimary.id);
}
