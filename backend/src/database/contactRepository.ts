import pool from '../database/connection';
import { Contact, LinkPrecedence } from '../types';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export async function findContactsByEmailOrPhone(
  email: string | null | undefined,
  phoneNumber: string | null | undefined
): Promise<Contact[]> {
  const conditions: string[] = [];
  const params: (string | null)[] = [];

  if (email) {
    conditions.push('email = ?');
    params.push(email);
  }
  if (phoneNumber) {
    conditions.push('phoneNumber = ?');
    params.push(phoneNumber);
  }

  if (conditions.length === 0) return [];

  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT * FROM Contact WHERE (${conditions.join(' OR ')}) AND deletedAt IS NULL`,
    params
  );
  return rows as Contact[];
}

export async function findAllLinkedContacts(primaryId: number): Promise<Contact[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT * FROM Contact 
     WHERE (id = ? OR linkedId = ?) 
       AND deletedAt IS NULL
     ORDER BY createdAt ASC`,
    [primaryId, primaryId]
  );
  return rows as Contact[];
}

export async function findContactById(id: number): Promise<Contact | null> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT * FROM Contact WHERE id = ? AND deletedAt IS NULL`,
    [id]
  );
  const contacts = rows as Contact[];
  return contacts[0] ?? null;
}

export async function createContact(data: {
  email?: string | null;
  phoneNumber?: string | null;
  linkedId?: number | null;
  linkPrecedence: LinkPrecedence;
}): Promise<Contact> {
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO Contact (email, phoneNumber, linkedId, linkPrecedence, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, NOW(3), NOW(3))`,
    [data.email ?? null, data.phoneNumber ?? null, data.linkedId ?? null, data.linkPrecedence]
  );
  const newContact = await findContactById(result.insertId);
  return newContact!;
}

export async function updateContactToSecondary(
  id: number,
  primaryId: number
): Promise<void> {
  await pool.execute(
    `UPDATE Contact 
     SET linkedId = ?, linkPrecedence = 'secondary', updatedAt = NOW(3)
     WHERE id = ?`,
    [primaryId, id]
  );
}

export async function reassignSecondaries(
  oldPrimaryId: number,
  newPrimaryId: number
): Promise<void> {
  // All contacts that pointed to old primary now point to new primary
  await pool.execute(
    `UPDATE Contact 
     SET linkedId = ?, updatedAt = NOW(3)
     WHERE linkedId = ? AND deletedAt IS NULL`,
    [newPrimaryId, oldPrimaryId]
  );
}
