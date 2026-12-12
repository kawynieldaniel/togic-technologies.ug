# TOGIC TECHNOLOGIES — Security Specification

## 1. Core Data Invariants
1. **Identity & Role Integrity**: Customers can never self-assign `admin` or `employee` roles. Only the bootstrapped super admin (`kawooyadaniel075@gmail.com` with `email_verified == true`) or an existing active admin in `/admins/{uid}` can invite admins or employees, or modify `/admins` and `/employees`.
2. **PII Isolation**: `/users/{uid}`, `/orders/{orderId}`, `/payments/{paymentId}`, `/appointments/{appointmentId}`, and `/enquiries/{enquiryId}` contain PII (`phone`, `email`, `location`). Non-owners and non-staff cannot read or list these documents. Guest order tracking uses a dedicated non-PII `/orderTrackings/{trackingKey}` projection with `allow list: if false;`.
3. **Payment Integrity**: Customers can submit a payment record ONLY with `status == 'Awaiting Verification'` and `verifiedBy == ''`. Only Admins can mark payments `Verified` or `Rejected` and update an order's `paidAmount`, `balanceAmount`, and `paymentStatus`.
4. **Quotation Workflow Integrity**: Only Admins can create quotations. Customers can only accept or decline their own quotation when its current status is `Sent`, transitioning to `Accepted` or `Declined`.
5. **Order Lifecycle & Stock Integrity**: Customers create orders only with `status == 'Submitted'` and `paymentStatus == 'Unpaid'`. Customers can only cancel their own order prior to `In Progress` / `Completed` or update `paidAmount`/`status` solely via verified workflows; employees can only update assigned jobs (`status`, `workNotes`, `updatedAt`); terminal states (`Completed`, `Cancelled`) are locked except to Admins.
6. **Temporal & Schema Integrity**: Every document write validates strict key allowlists (`hasAll` + `hasOnly`), string `.size()` limits, valid ID regexes, and `request.time` for `createdAt`/`updatedAt`.
7. **Audit Log Immutability**: `/auditLogs` records are append-only by Admins and can never be updated or deleted.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Self-Admin Escalation**: Customer writes `/admins/{uid}` with `{ role: 'super_admin' }` without being `kawooyadaniel075@gmail.com` or holding a valid `/adminInvites/{email}`.
2. **Unverified Admin Spoof**: Token has `email == 'kawooyadaniel075@gmail.com'` but `email_verified == false`.
3. **Customer Self-Verify Payment**: Customer creates `/payments/{id}` with `status: 'Verified'` or updates `status` from `'Awaiting Verification'` to `'Verified'`.
4. **Shadow Field Injection on Order**: Customer creates `/orders/{id}` including an extra ghost key `isPaidOverride: true`.
5. **Order Owner Spoofing**: Customer A creates `/orders/{id}` with `customerId: 'customerB_uid'`.
6. **Blanket Order List Scraping**: Unauthenticated user or Customer A lists `/orders` without filtering to `customerId == auth.uid`.
7. **Guest Tracking List Scraping**: Guest runs `list` on `/orderTrackings`.
8. **Product Price Tampering**: Customer updates `/products/{id}` setting `sellingPrice: 1`.
9. **Terminal Order Mutation**: Customer updates an order whose status is `'Completed'` back to `'Submitted'`.
10. **ID Poisoning**: Attacker writes `/orders/${'a'.repeat(300)}` bypassing `isValidId()`.
11. **Audit Log Erasure**: Admin or employee attempts `delete` or `update` on `/auditLogs/{id}`.
12. **PII Snooping on Users**: Customer A attempts `get` on `/users/customerB_uid`.
