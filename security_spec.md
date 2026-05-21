# Security Specification for Algiers Train 2

## 1. Data Invariants
- A user can only edit their own profile (`/users/{userId}`).
- A chat message must have a senderId matching the auth.uid.
- Trip updates (`/tripUpdates/{tripId}`) can only be created/updated by signed-in users (or maybe restricted to specific roles in the future, but for now any signed-in user can report).
- Lost and Found posts can only be deleted/edited by the author.
- Participants can only update their own status in a trip.

## 2. The "Dirty Dozen" Payloads
1. **Identity Spoofing**: Attempt to create a chat message with a different `senderId`.
2. **Shadow Field injection**: Attempt to add `isAdmin: true` to a user profile.
3. **Orphaned Message**: Create a message in a non-existent trip chat.
4. **ID Poisoning**: Use a 2KB string as a `tripId`.
5. **State Skipping**: (Not applicable yet, no complex states).
6. **PII Leak**: Attempt to list all users' private settings.
7. **Size Attack**: Post a 500KB string as a message text.
8. **Immutability Breach**: Change the `timestamp` of a message after creation.
9. **Role Escalation**: Change someone else's trip participant status.
10. **Query Scrape**: Attempt to list all trip updates without specifying a tripId (if list allowed).
11. **Type Poisoning**: Send a number instead of a string for `senderNickname`.
12. **Terminal State Break**: (Not applicable yet).

## 3. Test Runner (Draft)
A `firestore.rules.test.ts` will be created to verify these.
