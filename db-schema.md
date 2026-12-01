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

## Table Structure

`?` marks an optional (nullable) field. Prisma `String` fields are represented as text in PostgreSQL unless a database annotation specifies otherwise.

### users

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **role** | ROLES | not null, default `User` | |
| **username** | TEXT | not null, unique | |
| **email** | TEXT | not null, unique | |
| **password** | TEXT | not null | |
| **wallet** | NUMERIC(10,2)? | default `10.00` | |
| **promoCodeId** | INTEGER? | nullable | `promo_codes.id` |

### products

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **name** | TEXT | not null, unique | |
| **description** | TEXT | not null | |
| **unit_price** | NUMERIC(10,2) | not null | |
| **stock** | INTEGER | not null | |
| **image_url** | TEXT | not null | |
| **like** | INTEGER | not null, default `0` | |
| **vue** | INTEGER | not null, default `0` | |

### transactions

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **userId** | INTEGER | not null | `users.id` |
| **total_price** | NUMERIC(10,2) | not null | |
| **date** | TIMESTAMP | not null, default current timestamp | |

### product_transactions

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **transactionId** | INTEGER | not null | `transactions.id` |
| **productId** | INTEGER | not null | `products.id` |
| **quantity** | INTEGER | not null | |
| **unit_price** | NUMERIC(10,2) | not null | |

### event

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **title** | TEXT | not null | |
| **date** | TIMESTAMP | not null, default current timestamp | |

### entries

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **eventId** | INTEGER | not null | `event.id` |
| **userId** | INTEGER | not null | `users.id` |
| **notes** | TEXT | not null | |
| **date** | TIMESTAMP | not null, default current timestamp | |
| **period** | EntryPeriod | not null | |

### decrees

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **title** | TEXT | not null | |
| **creatorId** | INTEGER | not null | `users.id` |
| **description** | TEXT | not null | |
| **expiration** | TIMESTAMP | not null | |
| **open** | BOOLEAN | not null, default `true` | |

### votes

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **decreeId** | INTEGER | not null | `decrees.id` |
| **userId** | INTEGER | not null | `users.id` |
| **vote** | BOOLEAN | not null | |

### copper_values

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **value** | NUMERIC(10,2) | not null | |
| **trend** | NUMERIC(10,2) | not null | |
| **date** | TIMESTAMP | not null, default current timestamp | |

### two_factor_auth

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **userId** | INTEGER | not null | `users.id` |
| **code** | TEXT | not null | |
| **enabled** | BOOLEAN | not null, default `false` | |
| **expiration** | TIMESTAMP | not null | |
| **date** | TIMESTAMP | not null, default current timestamp | |

### promo_codes

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **code** | TEXT | not null, unique | |
| **discount** | NUMERIC(10,2) | not null | |
| **expiration** | TIMESTAMP | not null | |
| **active** | BOOLEAN | not null, default `true` | |

### messages

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **senderId** | INTEGER | not null | `users.id` |
| **receiverId** | INTEGER? | nullable | `users.id` |
| **content** | TEXT | not null | |
| **createdAt** | TIMESTAMP | not null, default current timestamp | |

### product_likes

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **productId** | INTEGER | not null | `products.id` |
| **userId** | INTEGER | not null | `users.id` |

### logs

| Name | Type | Settings | References |
| --- | --- | --- | --- |
| **id** | INTEGER | PK, autoincrement | |
| **type** | Type | not null | |
| **message** | TEXT | not null | |
| **public** | BOOLEAN | not null, default `false` | |
| **userId** | INTEGER? | nullable | `users.id` (on delete: SET NULL) |
| **createdAt** | TIMESTAMP | not null, default current timestamp | |

## Indexes and Constraints

- `users`: unique on `username` and `email`; indexes on `role` and `wallet`.
- `products`: unique on `name`.
- `transactions`: index on `userId`.
- `product_transactions`: indexes on `transactionId` and `productId`.
- `event`: index on `date`.
- `entries`: indexes on `eventId`, `userId`, and `date`.
- `decrees`: index on `open`.
- `votes`: unique composite on `(decreeId, userId)`; index on `userId`.
- `two_factor_auth`: index on `userId`.
- `promo_codes`: unique on `code`.
- `messages`: indexes on `(senderId, createdAt)`, `(receiverId, createdAt)`, and `createdAt`.
- `product_likes`: unique composite on `(productId, userId)`; index on `userId`.
- `logs`: indexes on `createdAt` and `public`.

## Relationships

- `users.promoCodeId` → `promo_codes.id`: optional many-to-one (`UsedPromoCode`).
- `promo_codes` ↔ `users`: implicit many-to-many (`AuthorizedCodes`); Prisma manages the join table.
- `transactions.userId` → `users.id`: many-to-one.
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
