# Database Schema

## Summary

- [Database Type](#database-type)
- [Enums](#enums)
- [Table Structure](#table-structure)
- [Indexes and Constraints](#indexes-and-constraints)
- [Relationships](#relationships)
- [Database Diagram](#database-diagram)

## Database Type

- **Database system:** PostgreSQL

## Enums

### ROLES

- `User`
- `Editor`
- `Admin`

### EntryPeriod

- `MORNING`
- `EVENING`

### Type

- `INFO`
- `WARNING`
- `ERROR`

### Status

- `PENDING`
- `PAID`
- `FAILED`
- `CANCELED`

## Table Structure

`?` marks an optional (nullable) field. Prisma `String` fields are represented as text in PostgreSQL unless a database annotation specifies otherwise.

### users

| Name            | Type           | Settings                 | References       |
| --------------- | -------------- | ------------------------ | ---------------- |
| **id**          | INTEGER        | PK, autoincrement        |                  |
| **role**        | ROLES          | not null, default `User` |                  |
| **username**    | TEXT           | not null, unique         |                  |
| **email**       | TEXT           | not null, unique         |                  |
| **password**    | TEXT           | not null                 |                  |
| **wallet**      | NUMERIC(10,2)? | default `10.00`          |                  |
| **promoCodeId** | INTEGER?       | nullable                 | `promo_codes.id` |

### products

| Name            | Type          | Settings                       | References | Note |
| --------------- | ------------- | ------------------------------ | ---------- | ---- |
| **id**          | INTEGER       | 🔑 PK, not null, autoincrement |            |      |
| **name**        | VARCHAR       | not null, unique               |            |      |
| **description** | VARCHAR       | not null                       |            |      |
| **unit_price**  | NUMERIC(10,2) | not null                       |            |      |
| **stock**       | INTEGER       | not null                       |            |      |
| **image_url**   | VARCHAR       | not null                       |            |      |
| **like**        | INTEGER       | not null, default `0`          |            |      |
| **vue**         | INTEGER       | not null, default `0`          |            |      |

### transactions

| Name            | Type          | Settings                            | References                   | Note |
| --------------- | ------------- | ----------------------------------- | ---------------------------- | ---- |
| **id**          | INTEGER       | 🔑 PK, not null, autoincrement      |                              |      |
| **userId**      | INTEGER       | not null                            | fk_transactions_userId_users |      |
| **total_price** | NUMERIC(10,2) | not null                            |                              |      |
| **discount_amount** | NUMERIC(10,2) | not null, default `0.00`        |                              | Applied discount amount |
| **promo_code_id** | INTEGER? | nullable                             | `promo_codes.id`             |      |
| **status**      | Status        | not null, default `PENDING`          |                              |      |
| **stripe_session_id** | TEXT? | nullable, unique                     |                              |      |
| **date**        | TIMESTAMP     | not null, default current timestamp |                              |      |

### product_transactions

| Name              | Type    | Settings                       | References                                         | Note |
| ----------------- | ------- | ------------------------------ | -------------------------------------------------- | ---- |
| **id**            | INTEGER | 🔑 PK, not null, autoincrement |                                                    |      |
| **transactionId** | INTEGER | not null                       | fk_product_transactions_transactionId_transactions |      |
| **productId**     | INTEGER | not null                       | fk_product_transactions_productId_products         |      |
| **quantity**      | INTEGER | not null                       |                                                    |      |
| **unit_price**    | NUMERIC(10,2) | not null                 |                                                    | Price at purchase |

### event

| Name      | Type      | Settings                            | References | Note |
| --------- | --------- | ----------------------------------- | ---------- | ---- |
| **id**    | INTEGER   | 🔑 PK, not null, autoincrement      |            |      |
| **title** | VARCHAR   | not null                            |            |      |
| **date**  | TIMESTAMP | not null, default current timestamp |            |      |

### entries

| Name        | Type      | Settings                            | References               | Note |
| ----------- | --------- | ----------------------------------- | ------------------------ | ---- |
| **id**      | INTEGER   | 🔑 PK, not null, autoincrement      |                          |      |
| **eventId** | INTEGER   | not null                            | fk_entries_eventId_event |      |
| **userId**  | INTEGER   | not null                            | fk_entries_userId_users  |      |
| **notes**   | VARCHAR   | not null                            |                          |      |
| **date**    | TIMESTAMP | not null, default current timestamp |                          |      |

### decrees

| Name            | Type      | Settings                       | References                 | Note |
| --------------- | --------- | ------------------------------ | -------------------------- | ---- |
| **id**          | INTEGER   | 🔑 PK, not null, autoincrement |                            |      |
| **title**       | VARCHAR   | not null                       |                            |      |
| **creatorId**   | INTEGER   | not null                       | fk_decrees_creatorId_users |      |
| **description** | VARCHAR   | not null                       |                            |      |
| **expiration**  | TIMESTAMP | not null                       |                            |      |
| **open**        | BOOLEAN   | not null, default `true`       |                            |      |

### votes

| Name         | Type    | Settings                       | References                | Note |
| ------------ | ------- | ------------------------------ | ------------------------- | ---- |
| **id**       | INTEGER | 🔑 PK, not null, autoincrement |                           |      |
| **decreeId** | INTEGER | not null                       | fk_votes_decreeId_decrees |      |
| **userId**   | INTEGER | not null                       | fk_votes_userId_users     |      |
| **vote**     | BOOLEAN | not null                       |                           |      |

### copper_values

| Name      | Type          | Settings                            | References | Note |
| --------- | ------------- | ----------------------------------- | ---------- | ---- |
| **id**    | INTEGER       | 🔑 PK, not null, autoincrement      |            |      |
| **value** | NUMERIC(10,2) | not null                            |            |      |
| **trend** | NUMERIC(10,2) | not null                            |            |      |
| **date**  | TIMESTAMP     | not null, default current timestamp |            |      |

### two_factor_auth

| Name           | Type      | Settings                            | References                      | Note |
| -------------- | --------- | ----------------------------------- | ------------------------------- | ---- |
| **id**         | INTEGER   | 🔑 PK, not null, autoincrement      |                                 |      |
| **userId**     | INTEGER   | not null                            | fk_two_factor_auth_userId_users |      |
| **code**       | VARCHAR   | not null                            |                                 |      |
| **enabled**    | BOOLEAN   | not null, default `false`           |                                 |      |
| **expiration** | TIMESTAMP | not null                            |                                 |      |
| **date**       | TIMESTAMP | not null, default current timestamp |                                 |      |

### promo_codes

| Name           | Type          | Settings                       | References | Note |
| -------------- | ------------- | ------------------------------ | ---------- | ---- |
| **id**         | INTEGER       | 🔑 PK, not null, autoincrement |            |      |
| **code**       | VARCHAR       | not null, unique               |            |      |
| **discount**   | NUMERIC(10,2) | not null                       |            |      |
| **expiration** | TIMESTAMP     | not null                       |            |      |
| **active**     | BOOLEAN       | not null, default `true`       |            |      |

### messages

| Name           | Type      | Settings                            | References                   | Note |
| -------------- | --------- | ----------------------------------- | ---------------------------- | ---- |
| **id**         | INTEGER   | 🔑 PK, not null, autoincrement      |                              |      |
| **senderId**   | INTEGER   | not null                            | fk_messages_senderId_users   |      |
| **receiverId** | INTEGER   | nullable                            | fk_messages_receiverId_users |      |
| **content**    | VARCHAR   | not null                            |                              |      |
| **createdAt**  | TIMESTAMP | not null, default current timestamp |                              |      |

## Relationships

- `users.promoCodeId` → `promo_codes.id`: optional many-to-one (`UsedPromoCode`).
- `promo_codes` ↔ `users`: implicit many-to-many (`AuthorizedCodes`); Prisma manages the join table.
- `transactions.userId` → `users.id`: many-to-one.
- `transactions.promo_code_id` → `promo_codes.id`: optional many-to-one.
- `product_transactions.transactionId` → `transactions.id`: many-to-one.
- `product_transactions.productId` → `products.id`: many-to-one.
- `entries.eventId` → `event.id`: many-to-one.
- `entries.userId` → `users.id`: many-to-one.
- `decrees.creatorId` → `users.id`: many-to-one.
- `votes.decreeId` → `decrees.id`: many-to-one.
- `votes.userId` → `users.id`: many-to-one.
- `two_factor_auth.userId` → `users.id`: many-to-one.
- `messages.senderId` → `users.id`: many-to-one (`SentMessages`).
- `messages.receiverId` → `users.id`: optional many-to-one (`ReceivedMessages`).
- `product_likes.productId` → `products.id`: many-to-one, cascade delete.
- `product_likes.userId` → `users.id`: many-to-one, cascade delete.
- `logs.userId` → `users.id`: optional many-to-one; deleting a user sets `logs.userId` to null.

## Database Diagram

```mermaid
erDiagram
	users }o--o| promo_codes : uses
	users }o--o{ promo_codes : authorizes
	transactions }o--|| users : belongs_to
	product_transactions }o--|| transactions : references
	product_transactions }o--|| products : references
	entries }o--|| event : references
	entries }o--|| users : belongs_to
	decrees }o--|| users : created_by
	votes }o--|| decrees : references
	votes }o--|| users : cast_by
	two_factor_auth }o--|| users : belongs_to
	messages }o--|| users : sent_by
	messages }o--o| users : received_by
	product_likes }o--|| products : likes
	product_likes }o--|| users : created_by
	logs }o--o| users : authored_by

	users {
		INTEGER id PK
		ROLES role
		TEXT username UK
		TEXT email UK
		TEXT password
		NUMERIC wallet
		INTEGER promoCodeId FK
	}
	products {
		INTEGER id PK
		TEXT name UK
		TEXT description
		NUMERIC unit_price
		INTEGER stock
		TEXT image_url
		INTEGER like
		INTEGER vue
	}
	transactions {
		INTEGER id PK
		INTEGER userId FK
		NUMERIC total_price
		TIMESTAMP date
	}
	product_transactions {
		INTEGER id PK
		INTEGER transactionId FK
		INTEGER productId FK
		INTEGER quantity
		NUMERIC unit_price
	}
	event {
		INTEGER id PK
		TEXT title
		TIMESTAMP date
	}
	entries {
		INTEGER id PK
		INTEGER eventId FK
		INTEGER userId FK
		TEXT notes
		TIMESTAMP date
		EntryPeriod period
	}
	decrees {
		INTEGER id PK
		TEXT title
		INTEGER creatorId FK
		TEXT description
		TIMESTAMP expiration
		BOOLEAN open
	}
	votes {
		INTEGER id PK
		INTEGER decreeId FK
		INTEGER userId FK
		BOOLEAN vote
	}
	copper_values {
		INTEGER id PK
		NUMERIC value
		NUMERIC trend
		TIMESTAMP date
	}
	two_factor_auth {
		INTEGER id PK
		INTEGER userId FK
		TEXT code
		BOOLEAN enabled
		TIMESTAMP expiration
		TIMESTAMP date
	}
	promo_codes {
		INTEGER id PK
		TEXT code UK
		NUMERIC discount
		TIMESTAMP expiration
		BOOLEAN active
	}
	messages {
		INTEGER id PK
		INTEGER senderId FK
		INTEGER receiverId FK
		TEXT content
		TIMESTAMP createdAt
	}
	product_likes {
		INTEGER id PK
		INTEGER productId FK
		INTEGER userId FK
	}
	logs {
		INTEGER id PK
		Type type
		TEXT message
		BOOLEAN public
		INTEGER userId FK
		TIMESTAMP createdAt
	}
```
