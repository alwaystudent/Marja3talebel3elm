import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { SEED_BOOKS, SEED_DISCIPLINES, SEED_SCHOLARS, SEED_TERMS } from '../data/seedData';
import {
  Book,
  Bookmark,
  BreakdownItem,
  Discipline,
  LIMITS,
  Scholar,
  Term,
  TermComment,
  TermNote,
} from '../types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

function clip(value: string, max: number): string {
  return (value || '').trim().slice(0, max);
}

function sanitizeBreakdown(items: BreakdownItem[]): BreakdownItem[] {
  return items
    .filter((i) => i.title.trim().length > 0)
    .slice(0, LIMITS.TERM_BREAKDOWN_ITEMS)
    .map((item) => ({
      title: clip(item.title, LIMITS.TERM_BREAKDOWN_ITEM_TITLE),
      detail: clip(item.detail, LIMITS.TERM_BREAKDOWN_ITEM_DETAIL),
      category: item.category,
    }));
}

function sanitizeStringList(list: string[], maxItems: number, maxLen = 120): string[] {
  return list
    .map((s) => clip(s, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export async function checkIsAdminDoc(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function savePrivateUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
}): Promise<void> {
  if (!user.email) return;
  const path = `users/${user.uid}/profile/info`;
  try {
    await setDoc(doc(db, 'users', user.uid, 'profile', 'info'), {
      userId: user.uid,
      displayName: clip(user.displayName || 'مستخدم', LIMITS.AUTHOR_NAME),
      email: clip(user.email, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/* ==================== PUBLIC CATALOG READS ==================== */
export async function fetchDisciplines(): Promise<Discipline[]> {
  try {
    const q = query(collection(db, 'disciplines'), orderBy('sortOrder', 'asc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Discipline);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'disciplines');
  }
}

export async function fetchTerms(): Promise<Term[]> {
  try {
    const q = query(collection(db, 'terms'), orderBy('title', 'asc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Term);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'terms');
  }
}

export async function fetchScholars(): Promise<Scholar[]> {
  try {
    const q = query(collection(db, 'scholars'), orderBy('name', 'asc'), limit(120));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Scholar);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'scholars');
  }
}

export async function fetchBooks(): Promise<Book[]> {
  try {
    const q = query(collection(db, 'books'), orderBy('title', 'asc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Book);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'books');
  }
}

/* ==================== ADMIN CATALOG WRITES ==================== */
export async function saveDiscipline(
  input: Omit<Discipline, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const path = `disciplines/${input.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'disciplines', input.id), {
        id: input.id,
        name: clip(input.name, LIMITS.DISCIPLINE_NAME),
        subtitle: clip(input.subtitle, LIMITS.DISCIPLINE_SUBTITLE),
        accentColor: input.accentColor,
        sortOrder: Number.isFinite(input.sortOrder) ? Math.min(1000, Math.max(0, input.sortOrder)) : 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'disciplines', input.id), {
        name: clip(input.name, LIMITS.DISCIPLINE_NAME),
        subtitle: clip(input.subtitle, LIMITS.DISCIPLINE_SUBTITLE),
        accentColor: input.accentColor,
        sortOrder: Number.isFinite(input.sortOrder) ? Math.min(1000, Math.max(0, input.sortOrder)) : 1,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeDiscipline(id: string): Promise<void> {
  const path = `disciplines/${id}`;
  try {
    await deleteDoc(doc(db, 'disciplines', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTerm(input: Omit<Term, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const path = `terms/${input.id}`;
  const payload = {
    title: clip(input.title, LIMITS.TERM_TITLE),
    disciplineId: input.disciplineId,
    category: input.category,
    linguisticDef: clip(input.linguisticDef, LIMITS.TERM_LINGUISTIC),
    technicalDef: clip(input.technicalDef, LIMITS.TERM_TECHNICAL),
    evidence: clip(input.evidence, LIMITS.TERM_EVIDENCE),
    sourceCitation: clip(input.sourceCitation, LIMITS.TERM_CITATION),
    scholarName: clip(input.scholarName, LIMITS.TERM_SCHOLAR),
    bookTitle: clip(input.bookTitle, LIMITS.TERM_BOOK),
    madhhabOrEra: clip(input.madhhabOrEra, LIMITS.TERM_ERA),
    breakdownTitle: clip(input.breakdownTitle, LIMITS.TERM_BREAKDOWN_TITLE),
    breakdown: sanitizeBreakdown(input.breakdown),
    tags: sanitizeStringList(input.tags, LIMITS.TERM_TAGS_MAX, 48),
    featured: Boolean(input.featured),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'terms', input.id), {
        id: input.id,
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'terms', input.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeTerm(id: string): Promise<void> {
  const path = `terms/${id}`;
  try {
    await deleteDoc(doc(db, 'terms', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveScholar(
  input: Omit<Scholar, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const path = `scholars/${input.id}`;
  const payload = {
    name: clip(input.name, LIMITS.SCHOLAR_NAME),
    kunya: clip(input.kunya, LIMITS.SCHOLAR_KUNYA),
    era: clip(input.era, LIMITS.SCHOLAR_ERA),
    years: clip(input.years, LIMITS.SCHOLAR_YEARS),
    school: clip(input.school, LIMITS.SCHOLAR_SCHOOL),
    specialty: clip(input.specialty, LIMITS.SCHOLAR_SPECIALTY),
    biography: clip(input.biography, LIMITS.SCHOLAR_BIO),
    notableWorks: sanitizeStringList(input.notableWorks, LIMITS.SCHOLAR_WORKS_MAX, 120),
    quote: clip(input.quote, LIMITS.SCHOLAR_QUOTE),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'scholars', input.id), {
        id: input.id,
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'scholars', input.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeScholar(id: string): Promise<void> {
  const path = `scholars/${id}`;
  try {
    await deleteDoc(doc(db, 'scholars', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveBook(input: Omit<Book, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const path = `books/${input.id}`;
  const payload = {
    title: clip(input.title, LIMITS.BOOK_TITLE),
    author: clip(input.author, LIMITS.BOOK_AUTHOR),
    disciplineId: input.disciplineId,
    bookType: input.bookType,
    century: clip(input.century, LIMITS.BOOK_CENTURY),
    volumes: clip(input.volumes, LIMITS.BOOK_VOLUMES),
    editionNote: clip(input.editionNote, LIMITS.BOOK_EDITION),
    summary: clip(input.summary, LIMITS.BOOK_SUMMARY),
    keyTopics: sanitizeStringList(input.keyTopics, LIMITS.BOOK_TOPICS_MAX, 80),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'books', input.id), {
        id: input.id,
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'books', input.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeBook(id: string): Promise<void> {
  const path = `books/${id}`;
  try {
    await deleteDoc(doc(db, 'books', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ==================== PUBLIC COMMENTS ON A TERM ==================== */
export async function fetchTermComments(termId: string): Promise<TermComment[]> {
  const path = `terms/${termId}/comments`;
  try {
    const q = query(collection(db, 'terms', termId, 'comments'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TermComment, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addTermComment(termId: string, content: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('يجب تسجيل الدخول لإضافة تعليق');
  const commentId = `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `terms/${termId}/comments/${commentId}`;
  try {
    await setDoc(doc(db, 'terms', termId, 'comments', commentId), {
      termId,
      authorId: user.uid,
      authorName: clip(user.displayName || 'قارئ كريم', LIMITS.AUTHOR_NAME),
      content: clip(content, LIMITS.COMMENT_CONTENT),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTermComment(termId: string, commentId: string, content: string): Promise<void> {
  const path = `terms/${termId}/comments/${commentId}`;
  try {
    await updateDoc(doc(db, 'terms', termId, 'comments', commentId), {
      content: clip(content, LIMITS.COMMENT_CONTENT),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTermComment(termId: string, commentId: string): Promise<void> {
  const path = `terms/${termId}/comments/${commentId}`;
  try {
    await deleteDoc(doc(db, 'terms', termId, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ==================== PRIVATE USER NOTES & BOOKMARKS ==================== */
export async function fetchUserTermNotes(uid: string): Promise<Record<string, TermNote>> {
  const path = `users/${uid}/termNotes`;
  try {
    const q = query(collection(db, 'users', uid, 'termNotes'), limit(200));
    const snap = await getDocs(q);
    const map: Record<string, TermNote> = {};
    snap.docs.forEach((d) => {
      map[d.id] = d.data() as TermNote;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserTermNote(
  uid: string,
  termId: string,
  noteText: string,
  exists: boolean,
): Promise<void> {
  const path = `users/${uid}/termNotes/${termId}`;
  try {
    if (!exists) {
      await setDoc(doc(db, 'users', uid, 'termNotes', termId), {
        userId: uid,
        termId,
        note: clip(noteText, LIMITS.NOTE_CONTENT),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'termNotes', termId), {
        note: clip(noteText, LIMITS.NOTE_CONTENT),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteUserTermNote(uid: string, termId: string): Promise<void> {
  const path = `users/${uid}/termNotes/${termId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'termNotes', termId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserBookmarks(uid: string): Promise<Record<string, Bookmark>> {
  const path = `users/${uid}/bookmarks`;
  try {
    const q = query(collection(db, 'users', uid, 'bookmarks'), limit(200));
    const snap = await getDocs(q);
    const map: Record<string, Bookmark> = {};
    snap.docs.forEach((d) => {
      map[d.id] = d.data() as Bookmark;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleUserBookmark(uid: string, termId: string, shouldBookmark: boolean): Promise<void> {
  const path = `users/${uid}/bookmarks/${termId}`;
  try {
    if (shouldBookmark) {
      await setDoc(doc(db, 'users', uid, 'bookmarks', termId), {
        userId: uid,
        termId,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'users', uid, 'bookmarks', termId));
    }
  } catch (error) {
    handleFirestoreError(error, shouldBookmark ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

/* ==================== ONE-CLICK ADMIN SEEDING ==================== */
export async function seedInitialLibraryToFirestore(): Promise<void> {
  try {
    const batch1 = writeBatch(db);
    for (const d of SEED_DISCIPLINES) {
      batch1.set(doc(db, 'disciplines', d.id), {
        ...d,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const t of SEED_TERMS) {
      batch1.set(doc(db, 'terms', t.id), {
        ...t,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch1.commit();

    const batch2 = writeBatch(db);
    for (const s of SEED_SCHOLARS) {
      batch2.set(doc(db, 'scholars', s.id), {
        ...s,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const b of SEED_BOOKS) {
      batch2.set(doc(db, 'books', b.id), {
        ...b,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch2.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}
