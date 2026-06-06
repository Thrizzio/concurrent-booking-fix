# Concurrency Explainer

**Your name:** Aadi Jain
**Date:** June 2026

---

## The Root Cause — Why Check-Then-Insert Fails

A race condition occurs when multiple requests try to access or modify the same data at nearly the same time, and the final result depends on the order in which those requests are processed. In the booking endpoint, the application first checks whether a seat is already booked using `findFirst()`, and then creates a booking using `create()`. These are two separate database operations.

The problem is the small time gap between the check and the insert. Imagine two users trying to book the same seat at exactly the same moment. Request A executes `findFirst()` and sees that the seat is available. Before Request A reaches the `create()` call, Request B also executes `findFirst()` and sees the same seat as available. Since neither request has inserted a booking yet, both checks succeed. Both requests then proceed to `create()`, resulting in two successful bookings for the same seat.

This issue cannot be solved simply by making the code run faster because there will always be a gap between the check and the insert. Under heavy traffic, even a gap of a few milliseconds is enough for multiple requests to pass through simultaneously. This is why the check-then-insert pattern is unsafe for resources that must remain unique.

---

## Why the Unique Constraint Fixes It

The `@@unique([seatId, showId])` constraint moves the responsibility for enforcing uniqueness from the application layer to the database layer. Databases are designed to handle concurrent operations safely and atomically. When two requests attempt to insert the same `(seatId, showId)` combination, the database guarantees that only one insert can succeed. The second insert is automatically rejected because it violates the unique constraint.

Unlike application code, the database performs this validation as part of the insert operation itself. There is no gap between checking and inserting because both actions happen atomically inside the database engine. This completely removes the race condition and guarantees that duplicate bookings cannot exist, regardless of how many requests arrive simultaneously.

---

## Why Rate Limiting Alone Is Not Enough

Rate limiting and concurrency protection solve different problems. A rate limiter protects the server from excessive traffic by restricting how many requests a user or IP address can send within a certain time window. However, it does not guarantee data consistency.

For example, suppose User A and User B both try to book Seat 10 for the same show. Each user sends only one request, which is well within the rate limit. Without the unique constraint, both requests can still execute at nearly the same time and both can successfully create a booking. The rate limiter has done its job because neither user exceeded the request limit, but the seat is still double-booked.

Therefore, rate limiting helps protect server resources and reduce abuse, while the unique constraint protects data integrity. Both layers are necessary, but they solve different problems.

---

## What P2002 Means and Why 409

`P2002` is a Prisma error code that indicates a unique constraint violation. In this project, it occurs when a request attempts to create a booking for a seat that has already been booked for the same show. The database rejects the insert because it would violate the `@@unique([seatId, showId])` constraint.

The correct HTTP response is `409 Conflict` because the request itself is valid, but it conflicts with the current state of the resource. Returning `400 Bad Request` would be incorrect because the client provided properly formatted and valid data. Returning `500 Internal Server Error` would also be incorrect because nothing is wrong with the server; the database is behaving exactly as intended. A `409 Conflict` clearly communicates that another booking already exists and that the request cannot be completed due to a resource conflict.

---

**Total word count:** ~500
